import { useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Lightbulb, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { taskflowApi } from '@/services/taskflowApi';

export function AssistantPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const breakdownMutation = useMutation({
    mutationFn: taskflowApi.aiBreakdown,
  });

  const describeMutation = useMutation({
    mutationFn: taskflowApi.aiDescribe,
  });

  const prioritizeQuery = useQuery({
    queryKey: ['ai', 'prioritize'],
    queryFn: () => taskflowApi.aiPrioritize(),
  });

  const suggestionsQuery = useQuery({
    queryKey: ['ai', 'suggestions'],
    queryFn: () => taskflowApi.aiSuggestions(),
  });

  const handleBreakdown = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await breakdownMutation.mutateAsync({
      title: title.trim(),
      description: description.trim() || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">AI Assistant</h1>
        <p className="text-sm text-slate-600">
          Break down tasks, generate descriptions, and get smart prioritization recommendations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Task Breakdown & Description Generator */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Task Breakdown &amp; Description</h2>
          </div>
          <form onSubmit={(e) => void handleBreakdown(e)} className="space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a task title (e.g. Build REST API documentation)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional context or description..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={breakdownMutation.isPending || !title.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {breakdownMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Break Down Task
              </button>
              <button
                type="button"
                disabled={describeMutation.isPending || !title.trim()}
                onClick={() => void describeMutation.mutateAsync({ title: title.trim() })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <Wand2 className="h-4 w-4" />
                Generate Description
              </button>
            </div>
          </form>

          {describeMutation.data ? (
            <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3.5 text-sm">
              <p className="mb-1 text-xs font-medium text-indigo-700">
                Source: {describeMutation.data.source} ({describeMutation.data.model})
              </p>
              <p className="text-slate-700">{describeMutation.data.description}</p>
            </div>
          ) : null}

          {breakdownMutation.data ? (
            <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-600">
                Source: {breakdownMutation.data.source} ({breakdownMutation.data.model})
              </p>
              {breakdownMutation.data.note ? (
                <p className="text-xs text-amber-700">{breakdownMutation.data.note}</p>
              ) : null}
              <ol className="space-y-2 pt-1">
                {breakdownMutation.data.subtasks.map((st, i) => (
                  <li key={i} className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm shadow-sm">
                    <span className="min-w-0 break-words text-slate-800">
                      {st.order}. {st.title}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500">{st.estimateMinutes}m</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>

        {/* Smart Prioritization & Suggestions */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-500" />
              <h2 className="text-base font-semibold text-slate-900">Productivity Suggestions</h2>
            </div>
            <div className="space-y-2.5">
              {(suggestionsQuery.data?.suggestions ?? []).map((s, idx) => (
                <div key={idx} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
                  <p className="font-medium text-slate-900">{s.title}</p>
                  <p className="mt-0.5 text-slate-600">{s.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-semibold text-slate-900">Smart Priority Queue</h2>
            {(prioritizeQuery.data?.recommendations.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">No active tasks to prioritize yet.</p>
            ) : (
              <ul className="space-y-2">
                {prioritizeQuery.data?.recommendations.map((rec) => (
                  <li key={rec.id} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900">{rec.title}</span>
                      <span className="text-xs font-semibold text-indigo-700">Score {rec.score}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{rec.reasoning}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
