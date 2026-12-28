import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

const toNumber = (text: string) => Number(text.match(/\$?([\d,]+)/)![1].replaceAll(',', ''))
const read = async (locator: Locator) => toNumber(await locator.innerText())

/** A key figure at the top of a page. */
const figure = (page: Page, label: string) =>
  page.locator('dl > div').filter({ hasText: label }).locator('dd')

const thisMonth = (page: Page, region: string) =>
  page.getByRole('region', { name: region }).locator('h2 + p')

/** The last value in a chart's description, which is this month's. */
const chartNow = async (page: Page, title: string) => {
  const label = await page
    .getByRole('img', { name: new RegExp(`^${title}`) })
    .getAttribute('aria-label')
  return toNumber(label!.split(', ').at(-1)!.replace(/^[A-Z][a-z]{2} /, ''))
}

async function newDeal(page: Page, name: string, value: number) {
  const organization = await (
    await page.request.post('/api/organizations', { data: { name: `Dash ${name}` } })
  ).json()
  const data = { name, organization_id: organization.id, value, close_date: '2030-01-01' }
  return (await page.request.post('/api/deals', { data })).json()
}

test('winning a deal changes the figures and charts', async ({ page }) => {
  await newDeal(page, 'Dashboard winner', 1234)
  await page.goto('/')
  const open = await read(figure(page, 'Open pipeline'))
  const revenue = await read(thisMonth(page, 'Revenue won'))
  const count = await read(thisMonth(page, 'Deals won'))
  expect(await chartNow(page, 'Revenue won per month')).toBe(revenue)

  await page.getByRole('link', { name: 'Deals', exact: true }).click()
  await page.getByRole('button', { name: 'Edit Dashboard winner' }).click()
  await page.getByRole('dialog').getByLabel('Stage').selectOption('won')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()

  await expect.poll(() => read(thisMonth(page, 'Revenue won'))).toBe(revenue + 1234)
  await expect.poll(() => read(thisMonth(page, 'Deals won'))).toBe(count + 1)
  await expect.poll(() => read(figure(page, 'Open pipeline'))).toBe(open - 1234)
  expect(await chartNow(page, 'Revenue won per month')).toBe(revenue + 1234)
  expect(await chartNow(page, 'Deals won per month')).toBe(count + 1)
  await expect(page.getByRole('region', { name: 'Recent activity', exact: true })).toContainText(
    'Moved from New to Won',
  )
})

test('follow-ups appear, count when overdue and go when done', async ({ page }) => {
  const deal = await newDeal(page, 'Dashboard follow up', 10)
  await page.goto('/')
  const followUps = page.getByRole('region', { name: 'Follow-ups' })
  const overdue = async () => toNumber(await followUps.locator('h2').innerText())
  const before = await overdue()

  await page.goto(`/deals/${deal.id}`)
  for (const [text, date] of [
    ['Upcoming test follow up', '2030-01-01'],
    ['Overdue test follow up', '2020-01-01'],
  ]) {
    await page.getByRole('button', { name: 'Log activity' }).click()
    await page.getByLabel('Description').fill(text)
    await page.getByLabel('Follow-up date').fill(date)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }

  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(followUps).toContainText('Upcoming test follow up')
  await expect.poll(overdue).toBe(before + 1)

  await followUps.getByRole('button', { name: 'Mark done: Overdue test follow up' }).click()
  await expect(followUps.getByText('Overdue test follow up')).toHaveCount(0)
  await expect.poll(overdue).toBe(before)
  await followUps.getByRole('button', { name: 'Mark done: Upcoming test follow up' }).click()
  await expect(followUps.getByText('Upcoming test follow up')).toHaveCount(0)
})

test('the open totals match the board', async ({ page }) => {
  await page.goto('/')
  const open = await read(figure(page, 'Open pipeline'))
  const expected = await read(figure(page, 'Expected revenue'))
  await page.goto('/pipeline')
  await expect(figure(page, 'Open value')).toBeVisible()
  expect(await read(figure(page, 'Open value'))).toBe(open)
  expect(await read(figure(page, 'Expected revenue'))).toBe(expected)
})

test('hovering shows details, and the lists scroll', async ({ page }) => {
  await page.goto('/')
  const tip = page.getByRole('tooltip')

  await page.getByRole('button', { name: 'Proposal stage details' }).hover()
  await expect(tip).toContainText('Kept from Qualified')

  for (const title of ['Revenue won per month', 'Deals won per month']) {
    await page.getByRole('img', { name: new RegExp(`^${title}`) }).locator('svg').first().hover()
    await expect(tip).toContainText('Revenue won')
  }

  const list = page.getByRole('region', { name: 'Recent activity list' })
  await list.hover()
  await page.mouse.wheel(0, 200)
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
})

test('the biggest won deals and top organizations link to their pages', async ({ page }) => {
  const deal = await newDeal(page, 'Dashboard whale', 9_000_000)
  await page.request.patch(`/api/deals/${deal.id}`, { data: { stage: 'won' } })
  await page.goto('/')

  const deals = page.getByRole('region', { name: 'Biggest deals won' })
  await expect(deals.getByRole('listitem').first()).toContainText('Dashboard whale')
  const organizations = page.getByRole('region', { name: 'Top 5 organizations' })
  await expect(organizations.getByRole('listitem').first()).toContainText('$9,000,000 USD')

  await deals.getByRole('link', { name: 'Dashboard whale' }).click()
  await expect(page).toHaveURL(`/deals/${deal.id}`)
  // Later tests sort the deals by value, so take this one out again.
  await page.request.delete(`/api/deals/${deal.id}`)
})
