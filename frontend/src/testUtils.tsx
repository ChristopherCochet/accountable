import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { ToastProvider } from './components/Toast'

export function renderWithApp(ui: ReactNode, path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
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

/** Sample records, shaped like the backend's answers. */
export const sample = {
  organization: {
    id: 7,
    name: 'Acme',
    website: 'https://acme.example.com',
    industry: 'Printing',
    notes: null,
    contact_count: 1,
    deal_count: 1,
  },
  contact: {
    id: 3,
    name: 'Ada Byron',
    organization_id: 7,
    organization_name: 'Acme',
    email: 'ada@acme.example.com',
    phone: '+1 555 0100',
    job_title: 'Buyer',
    status: 'lead',
  },
  deal: {
    id: 5,
    name: 'Scanners',
    organization_id: 7,
    organization_name: 'Acme',
    contact_id: 3,
    contact_name: 'Ada Byron',
    stage: 'proposal',
    value: 2000,
    probability: 50,
    close_date: '2020-03-01',
    position: 0,
  },
  activity: {
    id: 11,
    kind: 'call',
    contact_id: 3,
    deal_id: null,
    description: 'Rang them',
    occurred_at: '2026-12-01T09:00:00',
    follow_up_date: '2020-01-05',
    follow_up_done: false,
    about_name: 'Ada Byron',
    organization_name: 'Acme',
  },
}
