import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Deal } from '../../api/types'
import { toIsoDate } from '../../format'
import { fakeApi, renderWithApp } from '../../testUtils'
import { DealForm } from './DealForm'

const deal = {
  id: 3,
  name: 'Big one',
  organization_id: 7,
  contact_id: 8,
  stage: 'proposal',
  value: 500,
  probability: 65,
  close_date: '2027-03-01',
} as Deal

async function show(existing?: Deal) {
  const calls = fakeApi({
    'GET /api/organizations': {
      body: [
        { id: 7, name: 'Acme' },
        { id: 9, name: 'Other' },
      ],
    },
    'GET /api/contacts': {
      body: [
        { id: 8, name: 'Ada', organization_id: 7 },
        { id: 10, name: 'Bo', organization_id: 9 },
      ],
    },
    'POST /api/deals': { status: 201, body: {} },
    'PATCH /api/deals/3': { status: 500, body: { detail: 'Could not save' } },
  })
  const onClose = vi.fn()
  const user = renderWithApp(<DealForm deal={existing} onClose={onClose} />)
  await screen.findByRole('button', { name: 'Save' })
  const sent = () => calls.filter((call) => !call.key.startsWith('GET'))
  return { user, onClose, sent }
}

const field = (name: string) => screen.getByLabelText(name)
const save = () => screen.getByRole('button', { name: 'Save' })

describe('DealForm', () => {
  it('checks required fields and numbers', async () => {
    const { user, sent } = await show()
    await user.type(field('Name'), '  ')
    await user.type(field('Value (USD)'), '-5')
    await user.clear(field('Probability (%)'))
    await user.type(field('Probability (%)'), '101')
    await user.click(save())
    expect(await screen.findByText('Enter a name')).toBeVisible()
    expect(screen.getByText('Choose an organization')).toBeVisible()
    expect(screen.getByText('Enter a whole number of dollars, 0 or more')).toBeVisible()
    expect(screen.getByText('Enter a whole number from 0 to 100')).toBeVisible()
    expect(screen.getByText('Enter a close date')).toBeVisible()
    expect(sent()).toEqual([])
  })

  it('only offers contacts of the chosen organization', async () => {
    const { user } = await show(deal)
    const options = () => [...field('Main contact').querySelectorAll('option')].map((o) => o.text)
    expect(options()).toEqual(['None', 'Ada'])
    await user.selectOptions(field('Organization'), 'Other')
    expect(options()).toEqual(['None', 'Bo'])
    expect(field('Main contact')).toHaveValue('')
  })

  it('follows the stage with the probability and close date', async () => {
    const { user } = await show(deal)
    await user.selectOptions(field('Stage'), 'Won')
    expect(field('Probability (%)')).toHaveValue('100')
    expect(field('Probability (%)')).toHaveAttribute('readonly')
    expect(field('Close date')).toHaveValue(toIsoDate(new Date()))
    await user.selectOptions(field('Stage'), 'Proposal')
    expect(field('Probability (%)')).toHaveValue('65')
    expect(field('Close date')).toHaveValue('2027-03-01')
  })

  it('keeps a typed close date when the stage changes', async () => {
    const { user } = await show(deal)
    await user.clear(field('Close date'))
    await user.type(field('Close date'), '2027-09-09')
    await user.selectOptions(field('Stage'), 'Negotiation')
    expect(field('Close date')).toHaveValue('2027-09-09')
    // Closing fills in today, and reopening brings the typed date back.
    await user.selectOptions(field('Stage'), 'Won')
    await user.selectOptions(field('Stage'), 'Lost')
    expect(field('Close date')).toHaveValue(toIsoDate(new Date()))
    await user.selectOptions(field('Stage'), 'Qualified')
    expect(field('Close date')).toHaveValue('2027-09-09')
  })

  it('keeps a close date typed after closing', async () => {
    const { user } = await show(deal)
    await user.selectOptions(field('Stage'), 'Won')
    await user.clear(field('Close date'))
    await user.type(field('Close date'), '2026-11-11')
    await user.selectOptions(field('Stage'), 'Proposal')
    expect(field('Close date')).toHaveValue('2026-11-11')
  })

  it('sends a trimmed name and leaves out the fixed probability', async () => {
    const { user, sent, onClose } = await show()
    await user.type(field('Name'), ' New deal ')
    await user.selectOptions(field('Organization'), 'Acme')
    await user.selectOptions(field('Stage'), 'Lost')
    await user.type(field('Value (USD)'), '1,500')
    await user.type(field('Close date'), '2027-01-31')
    await user.click(save())
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(sent()[0].body).toEqual({
      name: 'New deal',
      organization_id: 7,
      contact_id: null,
      stage: 'lost',
      value: 1500,
      close_date: '2027-01-31',
    })
  })

  it('keeps the typed text when saving fails', async () => {
    const { user, onClose } = await show(deal)
    await user.clear(field('Name'))
    await user.type(field('Name'), 'Renamed')
    await user.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save')
    expect(field('Name')).toHaveValue('Renamed')
    expect(onClose).not.toHaveBeenCalled()
  })
})
