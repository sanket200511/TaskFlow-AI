import type { AuthUser } from '@/features/auth/types/auth.types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  categoryId: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedTasks {
  items: Task[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsOverview {
  total: number;
  completed: number;
  pending: number;
  inProgress: number;
  overdue: number;
  completionRate: number;
  dueToday: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
    createdAt: string;
  }>;
  upcoming: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
    createdAt: string;
  }>;
  recent: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
    createdAt: string;
  }>;
}

export interface ProductivityAnalytics {
  dailyTrend: Array<{ date: string; label: string; completed: number }>;
  weeklyCompleted: number;
}

export interface DistributionAnalytics {
  byPriority: Array<{ name: string; value: number; color: string }>;
  byCategory: Array<{ name: string; value: number; color: string }>;
}

export interface TaskFilters {
  search?: string;
  status?: TaskStatus | '';
  priority?: TaskPriority | '';
  categoryId?: string;
  sortBy?: 'createdAt' | 'dueDate' | 'priority' | 'title' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const taskflowApi = {
  // Tasks
  listTasks(filters: TaskFilters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    return apiRequest<PaginatedTasks>(`/tasks${qs ? `?${qs}` : ''}`);
  },
  createTask(payload: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    categoryId?: string | null;
    dueDate?: string | null;
  }) {
    return apiRequest<{ task: Task }>('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateTask(
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      status: TaskStatus;
      priority: TaskPriority;
      categoryId: string | null;
      dueDate: string | null;
    }>,
  ) {
    return apiRequest<{ task: Task }>(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteTask(id: string) {
    return apiRequest<{ message: string }>(`/tasks/${id}`, { method: 'DELETE' });
  },

  // Categories
  listCategories() {
    return apiRequest<{ categories: Category[] }>('/categories');
  },
  createCategory(payload: { name: string; color: string }) {
    return apiRequest<{ category: Category }>('/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateCategory(id: string, payload: Partial<{ name: string; color: string }>) {
    return apiRequest<{ category: Category }>(`/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteCategory(id: string) {
    return apiRequest<{ message: string }>(`/categories/${id}`, { method: 'DELETE' });
  },

  // Analytics
  getOverview() {
    return apiRequest<AnalyticsOverview>('/analytics/overview');
  },
  getProductivity() {
    return apiRequest<ProductivityAnalytics>('/analytics/productivity');
  },
  getDistribution() {
    return apiRequest<DistributionAnalytics>('/analytics/distribution');
  },

  // AI
  aiBreakdown(payload: { title: string; description?: string }) {
    return apiRequest<{
      source: 'gemini' | 'fallback';
      model: string;
      note?: string;
      subtasks: Array<{ title: string; priority: TaskPriority; estimateMinutes: number; order: number }>;
    }>('/ai/breakdown', { method: 'POST', body: JSON.stringify(payload) });
  },
  aiDescribe(payload: { title: string }) {
    return apiRequest<{
      source: 'gemini' | 'fallback';
      model: string;
      note?: string;
      description: string;
    }>('/ai/describe', { method: 'POST', body: JSON.stringify(payload) });
  },
  aiPrioritize() {
    return apiRequest<{
      source: 'deterministic';
      model: string;
      recommendations: Array<{
        id: string;
        title: string;
        priority: TaskPriority;
        status: TaskStatus;
        dueDate: string | null;
        score: number;
        reasoning: string;
      }>;
    }>('/ai/prioritize');
  },
  aiSuggestions() {
    return apiRequest<{
      source: 'deterministic';
      model: string;
      suggestions: Array<{ title: string; detail: string; category: string }>;
    }>('/ai/suggestions');
  },

  // Profile
  updateProfile(payload: { name: string }) {
    return apiRequest<{ user: AuthUser }>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
