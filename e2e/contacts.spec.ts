import { expect, test } from './fixtures'

test('add, search, sort, edit and delete a contact', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  const form = page.getByRole('dialog', { name: 'Add contact' })
  await form.getByLabel('Name').fill('Aaron Testwell')
  await form.getByLabel('Organization').selectOption({ label: 'Harborline Freight' })
  await form.getByLabel('Email').fill('aaron@example.com')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('link', { name: 'Aaron Testwell' })).toBeVisible()

  await page.getByRole('searchbox').fill('aaron@')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByRole('searchbox').fill('')

  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(page.locator('tbody tr td:first-child').first()).toHaveText('Aaron Testwell')

  await page.getByRole('button', { name: 'Edit Aaron Testwell' }).click()
  await page.getByLabel('Job title').fill('Chief tester')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await expect(page.getByRole('row', { name: /Aaron Testwell/ })).toContainText('Chief tester')

  await page.getByRole('button', { name: 'Delete Aaron Testwell' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('link', { name: 'Aaron Testwell' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('searchbox')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Aaron Testwell' })).toHaveCount(0)
})

test('filter by status, follow the links, edit and delete from the page', async ({ page }) => {
  const organization = await (
    await page.request.post('/api/organizations', { data: { name: 'Filter Test Ltd' } })
  ).json()
  await page.request.post('/api/contacts', {
    data: { name: 'Greta Testwell', organization_id: organization.id, status: 'customer' },
  })

  await page.goto('/contacts')
  const filter = page.getByRole('group', { name: 'Status' })
  await filter.getByRole('button', { name: 'Lead' }).click()
  await expect(page.locator('tbody tr').first()).toContainText('Lead')
  await expect(page.getByRole('link', { name: 'Greta Testwell' })).toHaveCount(0)
  await filter.getByRole('button', { name: 'Customer' }).click()
  await page.getByRole('link', { name: 'Greta Testwell' }).click()

  await page.getByRole('link', { name: 'Filter Test Ltd' }).click()
  const contacts = page.getByRole('region', { name: 'Contacts' })
  await contacts.getByRole('link', { name: 'Greta Testwell' }).click()

  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Status').selectOption('lead')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('definition').filter({ hasText: 'Lead' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('dialog')).toContainText('This also deletes 1 activity.')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL(/\/contacts$/)
  await expect(page.getByRole('link', { name: 'Greta Testwell' })).toHaveCount(0)
})
