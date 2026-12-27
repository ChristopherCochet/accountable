import { expect, test } from './fixtures'

test('add, search, sort, edit and delete a deal', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  const form = page.getByRole('dialog', { name: 'Add deal' })
  await form.getByLabel('Name').fill('Aardvark test deal')
  await form.getByLabel('Organization').selectOption({ label: 'Harborline Freight' })
  await form.getByLabel('Value (USD)').fill('999999')
  await form.getByLabel('Close date').fill('2020-01-05')
  await form.getByRole('button', { name: 'Save' }).click()
  const row = page.getByRole('row', { name: /Aardvark test deal/ })
  await expect(row).toContainText('$999,999 USD')
  await expect(row).toContainText('10%')
  await expect(row).toContainText('Late')

  await page.getByRole('searchbox').fill('999,999')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByRole('searchbox').fill('')

  const first = page.locator('tbody tr td:first-child').first()
  await page.getByRole('button', { name: 'Value' }).click()
  await page.getByRole('button', { name: 'Value' }).click()
  await expect(first).toHaveText('Aardvark test deal')
  await page.getByRole('button', { name: 'Close date' }).click()
  await expect(first).toHaveText('Aardvark test deal')

  await page.getByRole('button', { name: 'Edit Aardvark test deal' }).click()
  await page.getByRole('dialog').getByLabel('Stage').selectOption('proposal')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await expect(row).toContainText('Proposal')
  await expect(row).toContainText('50%')

  const filter = page.getByRole('group', { name: 'Stage' })
  await filter.getByRole('button', { name: 'Won' }).click()
  await expect(page).toHaveURL(/stage=won/)
  await expect(page.locator('tbody tr').first()).toContainText('Won')
  await expect(row).toHaveCount(0)
  await filter.getByRole('button', { name: 'Proposal' }).click()
  await expect(row).toBeVisible()

  await page.getByRole('button', { name: 'Delete Aardvark test deal' }).click()
  await expect(page.getByRole('dialog')).toContainText('This also deletes 1 activity.')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(row).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('searchbox')).toBeVisible()
  await expect(row).toHaveCount(0)
})

test('linked records, editing and deleting from the deal page', async ({ page }) => {
  const post = async (path: string, data: object) =>
    (await page.request.post(`/api/${path}`, { data })).json()
  const organization = await post('organizations', { name: 'Deal Page Ltd' })
  const contact = await post('contacts', { name: 'Dee Tester', organization_id: organization.id })
  await post('deals', {
    name: 'Linked test deal',
    organization_id: organization.id,
    contact_id: contact.id,
    value: 100,
    close_date: '2030-01-01',
  })

  await page.goto(`/organizations/${organization.id}`)
  const deals = page.getByRole('region', { name: 'Deals' })
  await deals.getByRole('link', { name: 'Linked test deal' }).click()
  await page.getByRole('link', { name: 'Dee Tester' }).click()
  await deals.getByRole('link', { name: 'Linked test deal' }).click()

  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Value (USD)').fill('250')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('$250 USD')).toBeVisible()

  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL(/\/deals$/)
  await expect(page.getByRole('link', { name: 'Linked test deal' })).toHaveCount(0)
})
