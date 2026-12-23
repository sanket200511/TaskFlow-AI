import { useQuery } from '@tanstack/react-query';
import { Activity, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { fetchHealth } from '@/services/api';

export function StatusPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              System Status
            </h1>
            <p className="text-sm text-slate-600">
              TaskFlow AI modular monolith foundation. Business features will be implemented in
              subsequent phases.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
          {isLoading ? (
            <div className="flex items-center gap-2.5 text-sm text-slate-600">
              <Activity className="h-4 w-4 animate-pulse text-indigo-600" />
              <span>Checking backend API health...</span>
            </div>
          ) : isError ? (
            <div className="flex items-start gap-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">API Unavailable</p>
                <p className="mt-0.5 text-rose-600">
                  {error instanceof Error ? error.message : 'Unable to reach the backend service.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>Backend API is healthy</span>
              </div>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-medium text-slate-900">{data?.service}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Environment</dt>
                  <dd className="font-medium text-slate-900">{data?.environment}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Uptime</dt>
                  <dd className="font-medium text-slate-900">{data?.uptimeSeconds}s</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
