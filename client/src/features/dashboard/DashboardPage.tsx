import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ListTodo,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link } from 'react-router-dom';
import { taskflowApi } from '@/services/taskflowApi';

export function DashboardPage() {
  const overviewQuery = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: () => taskflowApi.getOverview(),
  });
  const productivityQuery = useQuery({
    queryKey: ['analytics', 'productivity'],
    queryFn: () => taskflowApi.getProductivity(),
  });
  const distributionQuery = useQuery({
    queryKey: ['analytics', 'distribution'],
    queryFn: () => taskflowApi.getDistribution(),
  });

  if (overviewQuery.isLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-2 text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Loading dashboard metrics...</span>
      </div>
    );
  }

  const overview = overviewQuery.data;
  const productivity = productivityQuery.data;
  const distribution = distributionQuery.data;

  const statCards = [
    { label: 'Total Tasks', value: overview?.total ?? 0, icon: ListTodo, color: 'text-slate-700 bg-slate-100' },
    { label: 'Completed', value: overview?.completed ?? 0, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'In Progress', value: overview?.inProgress ?? 0, icon: Clock, color: 'text-indigo-700 bg-indigo-50' },
    { label: 'Overdue', value: overview?.overdue ?? 0, icon: AlertTriangle, color: 'text-rose-700 bg-rose-50' },
    { label: 'Completion Rate', value: `${overview?.completionRate ?? 0}%`, icon: TrendingUp, color: 'text-amber-700 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-600">Live overview of your tasks and productivity.</p>
        </div>
        <Link
          to="/tasks"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          Manage Tasks
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <span className={`rounded-lg p-1.5 ${color}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Completed Tasks (Last 7 Days)</h2>
            <span className="text-xs text-slate-500">
              {productivity?.weeklyCompleted ?? 0} this week
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productivity?.dailyTrend ?? []}>
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="completed" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Priority Distribution</h2>
          <div className="h-56">
            {(distribution?.byPriority ?? []).some((p) => p.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution?.byPriority ?? []}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {(distribution?.byPriority ?? []).map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No tasks yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {[
          { title: 'Due Today', items: overview?.dueToday ?? [], empty: 'Nothing due today.' },
          { title: 'Upcoming Deadlines', items: overview?.upcoming ?? [], empty: 'No upcoming deadlines.' },
          { title: 'Recently Created', items: overview?.recent ?? [], empty: 'No tasks created yet.' },
        ].map(({ title, items, empty }) => (
          <div key={title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">{title}</h2>
            {items.length === 0 ? (
              <p className="text-sm text-slate-500">{empty}</p>
            ) : (
              <ul className="space-y-2.5">
                {items.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                  >
                    <span className="truncate font-medium text-slate-800">{t.title}</span>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs font-medium capitalize text-slate-600 ring-1 ring-slate-200">
                      {t.priority}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
