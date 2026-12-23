import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { taskflowApi } from '@/services/taskflowApi';

const COLOR_PRESETS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9', '#8b5cf6'];

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLOR_PRESETS[0]);
  const [error, setError] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => taskflowApi.listCategories(),
  });

  const createMutation = useMutation({
    mutationFn: taskflowApi.createCategory,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      setName('');
      setError(null);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Failed to create category'),
  });

  const deleteMutation = useMutation({
    mutationFn: taskflowApi.deleteCategory,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }
    await createMutation.mutateAsync({ name: name.trim(), color });
  };

  const categories = categoriesQuery.data?.categories ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Categories</h1>
        <p className="text-sm text-slate-600">Organize your tasks with custom color-coded categories.</p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="min-w-[200px] flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-700">Category Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Engineering, Design, Personal"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Color</label>
          <div className="flex items-center gap-1.5">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setColor(preset)}
                style={{ backgroundColor: preset }}
                className={`h-8 w-8 rounded-full transition ${
                  color === preset ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                }`}
                aria-label={`Select color ${preset}`}
              />
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
        {error ? <p className="w-full text-sm text-rose-600">{error}</p> : null}
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span className="h-4 w-4 rounded-full" style={{ backgroundColor: cat.color }} />
              <span className="text-sm font-medium text-slate-900">{cat.name}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Delete category "${cat.name}"? Tasks will be uncategorized.`)) {
                  void deleteMutation.mutateAsync(cat.id);
                }
              }}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete ${cat.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {categories.length === 0 ? (
          <p className="text-sm text-slate-500">No categories yet. Create one above.</p>
        ) : null}
      </div>
    </div>
  );
}
