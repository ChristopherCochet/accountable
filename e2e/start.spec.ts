import { expect, test } from './fixtures'

test('the app opens on the dashboard, and every section shows sample data', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Follow-ups' })).toContainText('overdue')
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(10)
  await expect(page.locator('.recharts-line-curve')).toBeVisible()
  expect(await page.locator('.recharts-bar-rectangle').count()).toBeGreaterThan(8)
  await expect(page.locator('path[data-stage]')).toHaveCount(5)

  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const [section, sample] of [
    ['Organizations', 'Harborline Freight'],
    ['Contacts', 'Priya Lindqvist'],
    ['Deals', 'Warehouse scanners'],
  ]) {
    await nav.getByRole('link', { name: section }).click()
    await expect(page.getByRole('link', { name: sample, exact: true })).toBeVisible()
  }
  await nav.getByRole('link', { name: 'Pipeline' }).click()
  await expect(page.getByRole('button', { name: 'Warehouse scanners', exact: true })).toBeVisible()
})
