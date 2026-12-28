import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from '../App'
import { fakeApi, renderWithApp, sample } from '../testUtils'

const { organization, contact, deal, activity } = sample

const none = { contacts: 0, deals: 0, activities: 0 }
const impact = { contacts: 2, deals: 1, activities: 3 }

/** The three kinds of record, each with a list page and a detail page. */
const areas = [
  { area: 'organizations', record: organization, detail: { contacts: [contact], deals: [deal] } },
  { area: 'contacts', record: contact, detail: { deals: [deal] } },
  { area: 'deals', record: deal, detail: {} },
]

function show(path: string, replies: Parameters<typeof fakeApi>[0] = {}) {
  const calls = fakeApi({
    'GET /api/organizations': { body: [organization] },
    'GET /api/contacts': { body: [contact] },
    'GET /api/deals': { body: [deal] },
    ...Object.fromEntries(
      areas.flatMap(({ area, record, detail }) => [
        [`GET /api/${area}/${record.id}`, { body: { ...record, ...detail } }],
        [`GET /api/${area}/${record.id}/delete-impact`, { body: impact }],
        [`GET /api/${area}/${record.id}/timeline`, { body: [activity] }],
        [`DELETE /api/${area}/${record.id}`, { body: none }],
      ]),
    ),
    ...replies,
  })
  return { calls, user: renderWithApp(<App />, path) }
}

const dialog = () => screen.getByRole('dialog')

describe.each(areas)('$area', ({ area, record }) => {
  it('lists records, and opens the edit and add forms', async () => {
    const { user } = show(`/${area}`)
    await user.click(await screen.findByRole('button', { name: `Edit ${record.name}` }))
    expect(await screen.findByLabelText('Name')).toHaveValue(record.name)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: /^Add / }))
    expect(await screen.findByLabelText('Name')).toHaveValue('')
  })

  it('deletes from the list after saying what goes with it', async () => {
    const { user, calls } = show(`/${area}`)
    await user.click(await screen.findByRole('button', { name: `Delete ${record.name}` }))
    expect(await screen.findByText(/This also deletes/)).toBeVisible()
    await user.click(within(dialog()).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(calls.map((call) => call.key)).toContain(`DELETE /api/${area}/${record.id}`)
  })

  it('edits from the record page, and returns to the list after deleting', async () => {
    const { user } = show(`/${area}/${record.id}`)
    await user.click((await screen.findAllByRole('button', { name: 'Edit' }))[0])
    expect(await screen.findByLabelText('Name')).toHaveValue(record.name)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0])
    await screen.findByText(/This also deletes/)
    await user.click(within(dialog()).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('searchbox')).toBeVisible()
  })

  it('says when the record cannot be loaded', async () => {
    show(`/${area}/${record.id}`, {
      [`GET /api/${area}/${record.id}`]: { status: 404, body: { detail: 'Not found' } },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Not found')
  })

  it('says when the list cannot be loaded', async () => {
    show(`/${area}`, { [`GET /api/${area}`]: { status: 500, body: { detail: 'Broken' } } })
    expect(await screen.findByRole('alert')).toHaveTextContent('Broken')
  })
})

describe('activity on a record page', () => {
  const page = `/contacts/${contact.id}`
  const timeline = async () => screen.findByRole('region', { name: 'Activity' })

  it('logs, ticks, edits and deletes an entry', async () => {
    const { user, calls } = show(page, {
      'PATCH /api/activities/11': { body: activity },
      'DELETE /api/activities/11': { body: none },
    })
    const panel = await timeline()
    await user.click(within(panel).getByRole('button', { name: 'Log activity' }))
    expect(screen.getByLabelText('Type')).toHaveValue('note')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await user.click(await within(panel).findByRole('checkbox'))
    await user.click(within(panel).getByRole('button', { name: 'Edit Rang them' }))
    expect(screen.getByLabelText('Type')).toHaveValue('call')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await user.click(within(panel).getByRole('button', { name: 'Delete Rang them' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(calls.map((call) => call.key)).toEqual(
      expect.arrayContaining(['PATCH /api/activities/11', 'DELETE /api/activities/11']),
    )
  })

  it('shows a message when ticking or deleting fails', async () => {
    const failed = { status: 500, body: { detail: 'Not saved' } }
    const { user } = show(page, {
      'PATCH /api/activities/11': failed,
      'DELETE /api/activities/11': failed,
    })
    const panel = await timeline()
    await user.click(await within(panel).findByRole('checkbox'))
    expect(await screen.findByText('Not saved')).toBeVisible()
    await user.click(within(panel).getByRole('button', { name: 'Delete Rang them' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Delete' }))
    expect(dialog()).toBeVisible()
  })
})

describe('filters', () => {
  it('asks for contacts of one status', async () => {
    const { user, calls } = show('/contacts')
    await user.click(await screen.findByRole('button', { name: 'Qualified' }))
    await waitFor(() =>
      expect(calls.map((call) => call.key)).toContain('GET /api/contacts?status=qualified'),
    )
  })

  it('shows deals of one stage', async () => {
    const { user } = show('/deals')
    await user.click(await screen.findByRole('button', { name: 'Won' }))
    expect(await screen.findByText('No deals yet.')).toBeVisible()
  })
})
