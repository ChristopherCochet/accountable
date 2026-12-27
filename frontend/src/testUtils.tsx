import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { ToastProvider } from './components/Toast'

export function renderWithApp(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

type Reply = { status?: number; body: unknown }

/** Stands in for the backend. Returns the list of calls made. */
export function fakeApi(replies: Record<string, Reply>) {
  const calls: { key: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (path: string, options: RequestInit = {}) => {
    const key = `${options.method ?? 'GET'} ${path}`
    calls.push({ key, body: options.body ? JSON.parse(String(options.body)) : undefined })
    const reply = replies[key]
    if (!reply) return new Response('[]', { status: 200 })
    return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 })
  })
  return calls
}
