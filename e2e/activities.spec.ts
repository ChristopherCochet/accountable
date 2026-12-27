import { expect, test } from './fixtures'

test('log, edit, tick, undo and delete an activity, next to the automatic entries', async ({
  page,
}) => {
  const post = async (path: string, data: object) =>
    (await page.request.post(`/api/${path}`, { data })).json()
  const organization = await post('organizations', { name: 'Timeline Test Ltd' })
  const contact = await post('contacts', { name: 'Tim Liner', organization_id: organization.id })
  const deal = await post('deals', {
    name: 'Timeline test deal',
    organization_id: organization.id,
    contact_id: contact.id,
    value: 100,
    close_date: '2030-01-01',
  })

  await page.goto(`/contacts/${contact.id}`)
  const activity = page.getByRole('region', { name: 'Activity' })
  await activity.getByRole('button', { name: 'Log activity' }).click()
  const form = page.getByRole('dialog', { name: 'Log activity' })
  await form.getByLabel('Type').selectOption('call')
  await form.getByLabel('Description').fill('Talked about testing')
  await form.getByLabel('Follow-up date').fill('2030-02-01')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(activity.getByRole('listitem').first()).toContainText('Talked about testing')

  await activity.getByRole('button', { name: 'Edit Talked about testing' }).click()
  await page.getByLabel('Description').fill('Talked about test results')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(activity.getByText('Talked about test results')).toBeVisible()

  const tick = activity.getByRole('checkbox')
  await tick.click()
  await expect(tick).toBeChecked()
  await page.reload()
  await expect(tick).toBeChecked()
  await tick.click()
  await expect(tick).not.toBeChecked()

  // A status change and a stage change appear by themselves.
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Status').selectOption('qualified')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(activity.getByRole('listitem').first()).toContainText(
    'Status changed from Lead to Qualified',
  )
  await page.request.patch(`/api/deals/${deal.id}`, { data: { stage: 'proposal' } })
  await page.reload()
  await expect(activity.getByRole('listitem').first()).toContainText('Moved from New to Proposal')

  await page.goto(`/deals/${deal.id}`)
  await expect(activity).toContainText('Moved from New to Proposal')
  await page.goto(`/organizations/${organization.id}`)
  await expect(activity.getByRole('listitem')).toHaveCount(3)
  await expect(activity.getByRole('button')).toHaveCount(0)

  await page.goto(`/contacts/${contact.id}`)
  await activity.getByRole('button', { name: 'Delete Talked about test results' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(activity.getByText('Talked about test results')).toHaveCount(0)
})
