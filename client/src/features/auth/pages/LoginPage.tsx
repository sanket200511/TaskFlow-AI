import { Link, useNavigate } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { LoginForm } from '../components/LoginForm';
import { useAuth } from '../hooks/useAuth';
import type { LoginPayload } from '../types/auth.types';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (payload: LoginPayload) => {
    await login.mutateAsync(payload);
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto max-w-md pt-6">
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Layers className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Sign in to TaskFlow AI
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your credentials to access your workspace.
          </p>
        </div>

        <LoginForm
          onSubmit={handleLogin}
          isSubmitting={login.isPending}
          serverError={login.error instanceof Error ? login.error.message : null}
        />

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
