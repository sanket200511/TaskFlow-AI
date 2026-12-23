import { z } from 'zod';
import { env } from '../../config/env.js';
import { taskRepository } from '../tasks/task.repository.js';
import { callGeminiIfConfigured } from './ai.provider.js';
import type { GenerateDescriptionInput, TaskBreakdownInput } from './ai.validation.js';

const aiSubtaskSchema = z.object({
  title: z.string().min(1).max(200),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  estimateMinutes: z.number().int().min(5).max(480).default(30),
  order: z.number().int().min(1).default(1),
});

const aiSubtaskListSchema = z.array(aiSubtaskSchema).min(1).max(6);

export class AIService {
  async breakdownTask(input: TaskBreakdownInput) {
    const prompt = [
      `Break down the following task into 4-5 concise, actionable subtasks.`,
      `Task: ${input.title}`,
      input.description ? `Description: ${input.description}` : '',
      `Respond as a plain JSON array of objects with keys: title, priority (low|medium|high), estimateMinutes (number), order (number).`,
    ]
      .filter(Boolean)
      .join('\n');

    const aiResult = await callGeminiIfConfigured(prompt);
    if (aiResult) {
      try {
        const cleaned = aiResult.text.replace(/^```json\s*|\s*```$/g, '').trim();
        const parsed = aiSubtaskListSchema.safeParse(JSON.parse(cleaned));
        if (parsed.success) {
          return {
            source: 'gemini' as const,
            model: aiResult.model,
            subtasks: parsed.data,
          };
        }
      } catch {
        // Fall through to deterministic fallback below
      }
    }

    return {
      source: 'fallback' as const,
      model: 'deterministic-template',
      note: env.GEMINI_API_KEY
        ? 'Live Gemini provider was temporarily unavailable. Returned a structured deterministic breakdown.'
        : 'GEMINI_API_KEY is not configured. Returned a structured deterministic breakdown.',
      subtasks: [
        {
          title: `Clarify scope and success criteria for "${input.title}"`,
          priority: 'high' as const,
          estimateMinutes: 15,
          order: 1,
        },
        {
          title: `Gather required resources, references, and inputs`,
          priority: 'medium' as const,
          estimateMinutes: 20,
          order: 2,
        },
        {
          title: `Execute core implementation steps for "${input.title}"`,
          priority: 'high' as const,
          estimateMinutes: 45,
          order: 3,
        },
        {
          title: `Review, verify quality, and finalize deliverables`,
          priority: 'medium' as const,
          estimateMinutes: 20,
          order: 4,
        },
      ],
    };
  }

  async generateDescription(input: GenerateDescriptionInput) {
    const prompt = `Write a concise, practical task description (2-4 sentences) with clear acceptance criteria for the task titled: "${input.title}". Return plain text only.`;
    const aiResult = await callGeminiIfConfigured(prompt);

    if (aiResult) {
      return {
        source: 'gemini' as const,
        model: aiResult.model,
        description: aiResult.text,
      };
    }

    return {
      source: 'fallback' as const,
      model: 'deterministic-template',
      note: env.GEMINI_API_KEY
        ? 'Live Gemini provider was temporarily unavailable. Returned a deterministic description template.'
        : 'GEMINI_API_KEY is not configured. Returned a deterministic description template.',
      description: `Complete "${input.title}" with clear scope, verified outputs, and documented progress. Break work into manageable steps, confirm all dependencies are addressed, and mark the task complete once reviewed.`,
    };
  }

  async prioritizeTasks(userId: string) {
    const tasks = await taskRepository.findAllByUser(userId, 50);
    const active = tasks.filter((t) => t.status !== 'completed');
    const now = Date.now();

    const scored = active
      .map((t) => {
        let score = t.priority === 'high' ? 30 : t.priority === 'medium' ? 20 : 10;
        const reasons: string[] = [`${t.priority} priority`];

        if (t.dueDate) {
          const daysLeft = Math.ceil((t.dueDate.getTime() - now) / (1000 * 60 * 60 * 24));
          if (daysLeft < 0) {
            score += 40;
            reasons.push(`overdue by ${Math.abs(daysLeft)} day(s)`);
          } else if (daysLeft === 0) {
            score += 30;
            reasons.push('due today');
          } else if (daysLeft <= 2) {
            score += 20;
            reasons.push(`due in ${daysLeft} day(s)`);
          } else if (daysLeft <= 7) {
            score += 10;
            reasons.push('due this week');
          }
        }

        if (t.status === 'in_progress') {
          score += 10;
          reasons.push('already in progress');
        }

        return {
          id: t._id.toString(),
          title: t.title,
          priority: t.priority,
          status: t.status,
          dueDate: t.dueDate ? t.dueDate.toISOString() : null,
          score,
          reasoning: reasons.join(', '),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    return {
      source: 'deterministic' as const,
      model: 'priority-scoring-engine',
      recommendations: scored,
    };
  }

  async getSuggestions(userId: string) {
    const tasks = await taskRepository.findAllByUser(userId, 100);
    const now = Date.now();
    const active = tasks.filter((t) => t.status !== 'completed');
    const overdue = active.filter((t) => t.dueDate && t.dueDate.getTime() < now);
    const inProgress = active.filter((t) => t.status === 'in_progress');
    const highPriority = active.filter((t) => t.priority === 'high');

    const suggestions: Array<{ title: string; detail: string; category: string }> = [];

    if (overdue.length > 0) {
      suggestions.push({
        title: `Recover ${overdue.length} overdue task${overdue.length > 1 ? 's' : ''}`,
        detail: `Start with "${overdue[0].title}" or reschedule tasks that can safely move to next week.`,
        category: 'overdue',
      });
    }

    if (inProgress.length > 3) {
      suggestions.push({
        title: 'Reduce work in progress',
        detail: `You have ${inProgress.length} tasks in progress simultaneously. Finishing one before starting another improves focus.`,
        category: 'workload',
      });
    }

    if (highPriority.length > 0) {
      suggestions.push({
        title: 'Focus on high-priority items first',
        detail: `Block dedicated focus time for "${highPriority[0].title}" and your other ${highPriority.length - 1} high-priority task(s).`,
        category: 'focus',
      });
    }

    if (suggestions.length === 0) {
      suggestions.push({
        title: 'Your workload looks balanced',
        detail:
          active.length === 0
            ? 'Create a few tasks with priorities and due dates to receive tailored productivity insights.'
            : 'Keep up the steady progress and review upcoming deadlines each morning.',
        category: 'general',
      });
    }

    return {
      source: 'deterministic' as const,
      model: 'workload-analyzer',
      suggestions,
    };
  }
}

export const aiService = new AIService();
