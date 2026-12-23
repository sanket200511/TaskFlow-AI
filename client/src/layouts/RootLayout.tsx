import { Outlet } from 'react-router-dom';
import { Layers } from 'lucide-react';

export function RootLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Layers className="h-6 w-6 text-indigo-600" aria-hidden="true" />
            <span className="text-lg font-semibold tracking-tight">TaskFlow AI</span>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Phase 1 Foundation
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
