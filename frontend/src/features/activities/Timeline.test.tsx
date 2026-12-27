import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Activity } from '../../api/types'
import { Timeline } from './Timeline'

const entry = (values: Partial<Activity>): Activity => ({
  id: 1,
  kind: 'note',
  contact_id: null,
  deal_id: 1,
  description: 'x',
  occurred_at: '2026-12-01T09:00:00',
  follow_up_date: null,
  follow_up_done: false,
  about_name: 'Big one',
  organization_name: 'Acme',
  ...values,
})

const entries = [
  entry({ id: 2, kind: 'stage_change', description: 'Moved from New to Proposal' }),
  entry({ id: 1, kind: 'call', description: 'Rang them', follow_up_date: '2020-01-05' }),
]

function show() {
  const actions = { onEdit: vi.fn(), onDelete: vi.fn(), onDone: vi.fn() }
  render(<Timeline entries={entries} actions={actions} showAbout={() => false} />)
  return { actions, user: userEvent.setup(), items: screen.getAllByRole('listitem') }
}

describe('Timeline', () => {
  it('keeps the newest first order it is given', () => {
    const { items } = show()
    expect(items[0]).toHaveTextContent('Moved from New to Proposal')
    expect(items[1]).toHaveTextContent('Rang them')
  })

  it('gives entries written by the app no actions', () => {
    const { items } = show()
    expect(within(items[0]).queryByRole('button')).toBeNull()
    expect(within(items[0]).queryByRole('checkbox')).toBeNull()
  })

  it('lets a follow-up be ticked, edited and deleted', async () => {
    const { items, actions, user } = show()
    expect(items[1]).toHaveTextContent('overdue')
    await user.click(within(items[1]).getByRole('checkbox'))
    await user.click(within(items[1]).getByRole('button', { name: 'Edit Rang them' }))
    await user.click(within(items[1]).getByRole('button', { name: 'Delete Rang them' }))
    expect(actions.onDone).toHaveBeenCalledWith(entries[1], true)
    expect(actions.onEdit).toHaveBeenCalledWith(entries[1])
    expect(actions.onDelete).toHaveBeenCalledWith(entries[1])
  })
})
