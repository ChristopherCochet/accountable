import { expect, test } from './fixtures'

test('add, search, sort, edit and delete an organization', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  const form = page.getByRole('dialog', { name: 'Add organization' })
  await form.getByLabel('Name').fill('Zephyr Test Works')
  await form.getByLabel('Website').fill('zephyr.example.com')
  await form.getByLabel('Industry').fill('Testing')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('link', { name: 'Zephyr Test Works' })).toBeVisible()

  await page.getByRole('searchbox').fill('zephyr')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByRole('searchbox').fill('')

  const names = page.locator('tbody tr td:first-child')
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(names.last()).toHaveText('Zephyr Test Works')
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(names.first()).toHaveText('Zephyr Test Works')

  await page.getByRole('button', { name: 'Edit Zephyr Test Works' }).click()
  await page.getByLabel('Name').fill('Zephyr Works')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Zephyr Works' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete Zephyr Works' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Nothing else is deleted.')
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('link', { name: 'Zephyr Works' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Harborline Freight' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Zephyr Works' })).toHaveCount(0)
})

test('click a row to open its page, then edit and delete from there', async ({ page }) => {
  await page.request.post('/api/organizations', { data: { name: 'Quill Test Co' } })
  await page.goto('/organizations')
  await page.getByRole('row', { name: /Quill Test Co/ }).locator('td').nth(3).click()
  await expect(page.getByRole('heading', { name: 'Quill Test Co' })).toBeVisible()

  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Industry').fill('Stationery')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Stationery')).toBeVisible()

  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL(/\/organizations$/)
  await expect(page.getByRole('link', { name: 'Quill Test Co' })).toHaveCount(0)
})

test('the delete warning counts what is linked', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Delete Harborline Freight' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText(/This also deletes \d+ contacts?, \d+ deals? and \d+ activit/)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('link', { name: 'Harborline Freight' })).toBeVisible()
})
