import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { taskflowApi } from '@/services/taskflowApi';

export function CalendarPage() {
  const [current, setCurrent] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'calendar'],
    queryFn: () => taskflowApi.listTasks({ limit: 100 }),
  });

  const year = current.getFullYear();
  const month = current.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const tasksByDate = new Map<string, NonNullable<typeof tasksQuery.data>['items']>();
  for (const task of tasksQuery.data?.items ?? []) {
    if (!task.dueDate) continue;
    const key = task.dueDate.slice(0, 10);
    const list = tasksByDate.get(key) ?? [];
    list.push(task);
    tasksByDate.set(key, list);
  }

  const cells: Array<number | null> = [
    ...Array.from({ length: firstDayOfWeek }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const todayKey = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Calendar</h1>
          <p className="text-sm text-slate-600">View upcoming and overdue tasks by due date.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrent(new Date(year, month - 1, 1))}
            className="rounded-lg border border-slate-300 bg-white p-2 hover:bg-slate-50"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] text-center text-sm font-semibold text-slate-900">
            {current.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button
            type="button"
            onClick={() => setCurrent(new Date(year, month + 1, 1))}
            className="rounded-lg border border-slate-300 bg-white p-2 hover:bg-slate-50"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-600">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2.5">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {cells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="min-h-[84px] bg-slate-50/50 md:min-h-[96px]" />;
              }
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayTasks = tasksByDate.get(dateKey) ?? [];
              const isToday = dateKey === todayKey;
              return (
                <div key={dateKey} className="min-h-[84px] min-w-0 p-1.5 md:min-h-[96px] md:p-2">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                      isToday ? 'bg-indigo-600 text-white' : 'text-slate-700'
                    }`}
                  >
                    {day}
                  </span>
                  <div className="mt-1 space-y-1">
                    {dayTasks.slice(0, 3).map((t) => {
                      const overdue = t.status !== 'completed' && dateKey < todayKey;
                      const badge =
                        t.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 line-through'
                          : overdue
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-indigo-50 text-indigo-700';
                      return (
                        <div key={t.id} className={`truncate rounded px-1.5 py-0.5 text-[11px] font-medium ${badge}`}>
                          {t.title}
                        </div>
                      );
                    })}
                    {dayTasks.length > 3 ? (
                      <div className="text-[10px] text-slate-400">+{dayTasks.length - 3} more</div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
