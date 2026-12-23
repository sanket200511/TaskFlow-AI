import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StatusPage } from './StatusPage';

function renderWithQueryClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={client}>
      <StatusPage />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('StatusPage', () => {
  it('renders backend health information when the API succeeds', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'ok',
          service: 'taskflow-ai-api',
          environment: 'test',
          timestamp: new Date().toISOString(),
          uptimeSeconds: 42,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderWithQueryClient();

    expect(await screen.findByText('Backend API is healthy')).toBeInTheDocument();
    expect(screen.getByText('taskflow-ai-api')).toBeInTheDocument();
  });
});
