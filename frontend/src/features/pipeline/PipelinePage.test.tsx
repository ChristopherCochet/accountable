import { act, renderHook, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { queryKeys } from '../../api/queryKeys'
import type { Deal } from '../../api/types'
import { App } from '../../App'
import { fakeApi, renderWithApp, sample } from '../../testUtils'
import { useMoveDeal } from './hooks'

const won = { ...sample.deal, id: 6, name: 'Old win', stage: 'won', close_date: '2000-01-01' }
const fresh = { ...sample.deal, id: 8, name: 'Tablets', stage: 'new', close_date: '2099-01-01' }

async function show() {
  fakeApi({
    'GET /api/deals': { body: [sample.deal, won, fresh] },
    'GET /api/deals/5': { body: sample.deal },
  })
  const user = renderWithApp(<App />, '/pipeline')
  await screen.findByRole('button', { name: 'Scanners' })
  return user
}

const column = (name: string) => screen.getByRole('region', { name })

describe('Pipeline', () => {
  it('shows a column per stage, marks late cards and hides old wins', async () => {
    await show()
    expect(column('Proposal')).toHaveTextContent('Late, was due')
    expect(column('New')).toHaveTextContent('Closes')
    expect(screen.queryByRole('button', { name: 'Old win' })).toBeNull()
    expect(within(column('Won')).getByRole('link', { name: 'See all' })).toBeVisible()
  })

  it('adds a deal at the stage of the column', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Add a deal at Qualified' }))
    expect(await screen.findByLabelText('Stage')).toHaveValue('qualified')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Add deal' }))
    expect(await screen.findByLabelText('Stage')).toHaveValue('new')
  })

  it('opens a deal with a click', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Scanners' }))
    expect(await screen.findByRole('link', { name: '← Deals' })).toBeVisible()
  })

  it('opens a deal with Enter', async () => {
    const user = await show()
    screen.getByRole('button', { name: 'Scanners' }).focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('link', { name: '← Deals' })).toBeVisible()
  })

  it('picks a card up and puts it back with the keyboard', async () => {
    const user = await show()
    screen.getByRole('button', { name: 'Scanners' }).focus()
    await user.keyboard(' ')
    // jsdom has no layout, so which column it is over means nothing here.
    expect(await screen.findByText(/Picked up Scanners|Scanners is over/)).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(await screen.findByText('Scanners was not moved.')).toBeInTheDocument()
  })
})

function moving(status: number) {
  const client = new QueryClient()
  client.setQueryData(queryKeys.list('deals'), [sample.deal])
  fakeApi({ 'POST /api/deals/5/move': { status, body: status < 400 ? [] : { detail: 'No.' } } })
  const { result } = renderHook(useMoveDeal, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  })
  const stage = () => client.getQueryData<Deal[]>(queryKeys.list('deals'))![0].stage
  return { move: result.current, stage }
}

describe('useMoveDeal', () => {
  it('moves the card at once and tells the caller when saved', async () => {
    const { move, stage } = moving(200)
    const saved = vi.fn()
    act(() => move({ id: 5, stage: 'won', position: 0 }, saved))
    expect(stage()).toBe('won')
    await waitFor(() => expect(saved).toHaveBeenCalled())
  })

  it('puts the card back when saving fails', async () => {
    const { move, stage } = moving(500)
    act(() => move({ id: 5, stage: 'won', position: 0 }))
    await waitFor(() => expect(stage()).toBe('proposal'))
  })
})
