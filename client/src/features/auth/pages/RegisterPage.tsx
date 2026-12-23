import { Link, useNavigate } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { RegisterForm } from '../components/RegisterForm';
import { useAuth } from '../hooks/useAuth';
import type { RegisterPayload } from '../types/auth.types';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (payload: RegisterPayload) => {
    await register.mutateAsync(payload);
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
            Create your account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Start managing your tasks securely with TaskFlow AI.
          </p>
        </div>

        <RegisterForm
          onSubmit={handleRegister}
          isSubmitting={register.isPending}
          serverError={register.error instanceof Error ? register.error.message : null}
        />

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
