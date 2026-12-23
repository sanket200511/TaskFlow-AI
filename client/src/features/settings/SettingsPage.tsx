import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AUTH_QUERY_KEY, useAuth } from '@/features/auth/hooks/useAuth';
import { taskflowApi } from '@/services/taskflowApi';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateMutation = useMutation({
    mutationFn: taskflowApi.updateProfile,
    onSuccess: (data) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, data.user);
      setSaved(true);
      setError(null);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Failed to update profile'),
  });

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    await updateMutation.mutateAsync({ name: name.trim() });
  };

  const handleLogout = async () => {
    await logout.mutateAsync();
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Profile &amp; Settings</h1>
        <p className="text-sm text-slate-600">Manage your account details and session.</p>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email Address</label>
          <input
            type="email"
            value={user?.email ?? ''}
            disabled
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
          />
        </div>
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        {saved ? (
          <p className="flex items-center gap-1.5 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Profile updated.
          </p>
        ) : null}
        <button
          type="submit"
          disabled={updateMutation.isPending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          Save Changes
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Session</h2>
        <p className="mt-1 text-sm text-slate-600">
          Your session is secured with HTTP-only cookies and automatic refresh rotation.
        </p>
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={logout.isPending}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          Sign out of TaskFlow AI
        </button>
      </div>
    </div>
  );
}
