import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakeApi, renderWithApp } from '../../testUtils'
import { DealList } from './DealList'

const deal = (id: number, name: string, stage: string) => ({
  id,
  name,
  organization_id: 7,
  organization_name: 'Acme',
  contact_id: null,
  stage,
  value: 100,
  probability: 0,
  close_date: '2027-03-01',
})

async function show() {
  fakeApi({
    'GET /api/deals': {
      body: [deal(1, 'Alpha', 'won'), deal(2, 'Bravo', 'new'), deal(3, 'Charlie', 'proposal')],
    },
  })
  const user = renderWithApp(<DealList />)
  await screen.findByRole('table')
  return user
}

const names = () =>
  screen
    .queryAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

describe('DealList', () => {
  it('searches the stage by its name, not its hidden order', async () => {
    const user = await show()
    const search = screen.getByRole('searchbox')
    await user.type(search, 'proposal')
    expect(names()).toEqual(['Charlie'])
    // Won is the fifth stage, but no deal shows a 4.
    await user.clear(search)
    await user.type(search, '4')
    expect(names()).toEqual([])
  })

  it('sorts the stage in pipeline order', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Stage' }))
    expect(names()).toEqual(['Bravo', 'Charlie', 'Alpha'])
  })
})
