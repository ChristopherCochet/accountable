import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { cloneElement, type ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../../App'
import { fakeApi, renderWithApp, sample } from '../../testUtils'

// jsdom has no layout, so the charts are given a fixed size.
vi.mock('recharts', async (original) => ({
  ...(await original<typeof import('recharts')>()),
  ResponsiveContainer: ({
    children,
  }: {
    children: ReactElement<{ width: number; height: number }>
  }) => cloneElement(children, { width: 600, height: 210 }),
}))

const stages = ['new', 'qualified', 'proposal', 'negotiation', 'won']
const onDeal = { ...sample.activity, id: 12, contact_id: null, deal_id: 5, about_name: 'Scanners' }

const dashboard = {
  kpis: {
    open_value: 9000,
    expected_revenue: 4000,
    won_count: 1,
    won_revenue: 2000,
    overdue_count: 2,
  },
  won_by_month: [
    { month: '2026-11', count: 0, revenue: 0 },
    { month: '2026-12', count: 1, revenue: 2000 },
  ],
  funnel: stages.map((stage, index) => ({ stage, value: 5000 - index * 1000, count: 5 - index })),
  follow_ups: [sample.activity, { ...onDeal, follow_up_date: '2099-01-01' }],
  recent: [sample.activity, onDeal],
  top_deals: [{ ...sample.deal, close_date: '2026-12-01' }],
  top_organizations: [{ id: 7, name: 'Acme', value: 2000, count: 1 }],
}

const empty = {
  ...dashboard,
  follow_ups: [],
  recent: [],
  top_deals: [],
  top_organizations: [],
}

function show(body: unknown = dashboard, patch = 200) {
  const calls = fakeApi({
    'GET /api/dashboard': { body },
    'PATCH /api/activities/11': { status: patch, body: { detail: 'Not saved' } },
  })
  return { calls, user: renderWithApp(<App />) }
}

const region = (name: string) => screen.findByRole('region', { name })

describe('Dashboard', () => {
  it('shows the top fives, follow-ups and recent activity with links', async () => {
    show()
    const won = await region('Biggest deals won')
    expect(within(won).getByRole('link', { name: 'Scanners' })).toHaveAttribute('href', '/deals/5')
    expect(await region('Top 5 organizations')).toHaveTextContent('1 deal won')
    expect(await region('Follow-ups')).toHaveTextContent('2 overdue')
    const recent = await region('Recent activity')
    expect(within(recent).getByRole('link', { name: 'Ada Byron' })).toHaveAttribute(
      'href',
      '/contacts/3',
    )
  })

  it('marks a follow-up as done', async () => {
    const { user, calls } = show()
    await user.click((await screen.findAllByRole('button', { name: 'Mark done: Rang them' }))[0])
    await waitFor(() =>
      expect(calls).toContainEqual({
        key: 'PATCH /api/activities/11',
        body: { follow_up_done: true },
      }),
    )
  })

  it('shows the details of a month on hover', async () => {
    show()
    const revenue = await region('Revenue won')
    const chart = revenue.querySelector('.recharts-wrapper')!
    fireEvent.mouseMove(chart, { clientX: 580, clientY: 100 })
    expect(await within(revenue).findByRole('tooltip')).toHaveTextContent('Dec 2026')
  })

  it('says when there is nothing to show', async () => {
    show(empty)
    expect(await region('Follow-ups')).toHaveTextContent('Nothing to follow up.')
    expect(await region('Recent activity')).toHaveTextContent('No activity yet.')
    expect(await region('Biggest deals won')).toHaveTextContent('Nothing won yet.')
  })

  it('says when it cannot be loaded', async () => {
    fakeApi({ 'GET /api/dashboard': { status: 500, body: { detail: 'Broken' } } })
    renderWithApp(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Broken')
  })
})
