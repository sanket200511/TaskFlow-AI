import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Trash2 } from 'lucide-react';
import {
  taskflowApi,
  type PaginatedTasks,
  type Task,
  type TaskStatus,
} from '@/services/taskflowApi';

const COLUMNS: Array<{ status: TaskStatus; title: string; accent: string }> = [
  { status: 'todo', title: 'To Do', accent: 'border-t-slate-400' },
  { status: 'in_progress', title: 'In Progress', accent: 'border-t-indigo-500' },
  { status: 'completed', title: 'Completed', accent: 'border-t-emerald-500' },
];

export function KanbanPage() {
  const queryClient = useQueryClient();
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'kanban'],
    queryFn: () => taskflowApi.listTasks({ limit: 100 }),
  });

  const moveMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      taskflowApi.updateTask(id, { status }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks', 'kanban'] });
      const prev = queryClient.getQueryData<PaginatedTasks>(['tasks', 'kanban']);
      if (prev) {
        queryClient.setQueryData<PaginatedTasks>(['tasks', 'kanban'], {
          ...prev,
          items: prev.items.map((t) => (t.id === id ? { ...t, status } : t)),
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(['tasks', 'kanban'], ctx.prev);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: taskflowApi.deleteTask,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  const items = tasksQuery.data?.items ?? [];

  if (tasksQuery.isLoading) {
    return (
      <div className="flex min-h-[260px] items-center justify-center gap-2 text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Loading board...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Kanban Board</h1>
        <p className="text-sm text-slate-600">Drag and drop tasks across columns to update status.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const colTasks = items.filter((t: Task) => t.status === col.status);
          return (
            <div
              key={col.status}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggingId) {
                  void moveMutation.mutateAsync({ id: draggingId, status: col.status });
                  setDraggingId(null);
                }
              }}
              className={`min-h-[380px] rounded-xl border border-t-4 border-slate-200 bg-slate-100/70 p-4 ${col.accent}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">{col.title}</h2>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                  {colTasks.length}
                </span>
              </div>
              <div className="space-y-3">
                {colTasks.map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => setDraggingId(task.id)}
                    onDragEnd={() => setDraggingId(null)}
                    className="cursor-grab rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm transition hover:shadow active:cursor-grabbing"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 break-words text-sm font-medium text-slate-900">{task.title}</p>
                      <button
                        type="button"
                        onClick={() => void deleteMutation.mutateAsync(task.id)}
                        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 md:min-h-0 md:min-w-0 md:p-1"
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-4 w-4 md:h-3.5 md:w-3.5" />
                      </button>
                    </div>
                    {task.description ? (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{task.description}</p>
                    ) : null}
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 capitalize text-slate-600">
                        {task.priority}
                      </span>
                      {task.dueDate ? (
                        <span className="text-slate-500">
                          {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-2.5 border-t border-slate-100 pt-2 md:hidden">
                      <label className="sr-only" htmlFor={`kanban-status-${task.id}`}>
                        Status for {task.title}
                      </label>
                      <select
                        id={`kanban-status-${task.id}`}
                        aria-label={`Change status for ${task.title}`}
                        value={task.status}
                        onChange={(e) =>
                          void moveMutation.mutateAsync({
                            id: task.id,
                            status: e.target.value as TaskStatus,
                          })
                        }
                        className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>
                ))}
                {colTasks.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 py-8 text-center text-xs text-slate-400">
                    Drop tasks here
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
