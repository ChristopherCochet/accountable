import type { APIRequestContext, Page } from '@playwright/test'
import { expect, test } from './fixtures'

interface Deal {
  id: number
  name: string
  stage: string
  probability: number
}

const post = async (request: APIRequestContext, path: string, data: object) =>
  (await request.post(`/api/${path}`, { data })).json()

/** An organization with deals. The last one given ends up at the top of its column. */
async function setUp(page: Page, names: string[], values: object = {}): Promise<Deal[]> {
  const organization = await post(page.request, 'organizations', {
    name: `Board ${names[0]} ${Date.now()}`,
  })
  const deals: Deal[] = []
  for (const name of names) {
    deals.push(
      await post(page.request, 'deals', {
        name,
        organization_id: organization.id,
        value: 1000,
        close_date: '2030-01-01',
        ...values,
      }),
    )
  }
  return deals
}

const column = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const card = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const names = (page: Page, stage: string) =>
  page
    .getByTestId(`cards-${stage}`)
    .getByRole('button')
    .evaluateAll((cards) => cards.map((c) => c.getAttribute('aria-label')))

/** Drags one card onto another card or a column, the way a person would. */
async function drag(page: Page, from: string, to: ReturnType<typeof card>) {
  const start = (await card(page, from).boundingBox())!
  const end = (await to.boundingBox())!
  await page.mouse.move(start.x + start.width / 2, start.y + 20)
  await page.mouse.down()
  await page.mouse.move(start.x + start.width / 2, start.y + 32, { steps: 3 })
  await page.mouse.move(end.x + end.width / 2, end.y + 20, { steps: 15 })
  await page.mouse.up()
}

const saved = (page: Page) => page.waitForResponse((r) => r.url().endsWith('/move') && r.ok())

const header = (page: Page, name: string) => column(page, name).locator('header')

async function amount(page: Page, name: string) {
  const text = await header(page, name).innerText()
  return Number(text.match(/\$([\d,]+)/)![1].replaceAll(',', ''))
}

test('drag to another column and within one, with totals changing at once', async ({ page }) => {
  const [, , third] = await setUp(page, ['Mouse one', 'Mouse two', 'Mouse three'])
  await page.goto('/pipeline')
  await expect(card(page, 'Mouse three')).toBeVisible()

  // Hold the server's answer back, so the totals can be seen to change first.
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/deals/*/move', async (route) => {
    await held
    await route.continue()
  })
  const before = await amount(page, 'Qualified')
  const qualified = await names(page, 'qualified')
  await drag(page, 'Mouse three', card(page, qualified[0]!))
  await expect.poll(() => amount(page, 'Qualified')).toBe(before + 1000)
  release()
  await saved(page)
  await page.unroute('**/api/deals/*/move')
  await expect(card(page, 'Mouse three')).toContainText('25%')

  // Within a column: put One above Two.
  const response = saved(page)
  await drag(page, 'Mouse one', card(page, 'Mouse two'))
  await response
  await page.reload()
  await expect(card(page, 'Mouse one')).toBeVisible()
  expect((await names(page, 'new')).slice(0, 2)).toEqual(['Mouse one', 'Mouse two'])
  expect((await names(page, 'qualified'))[0]).toBe('Mouse three')
  await expect(page).toHaveURL(/pipeline/)

  await page.goto('/deals')
  const row = page.getByRole('row', { name: /Mouse three/ })
  await expect(row).toContainText('Qualified')
  await expect(row).toContainText('25%')
  await page.goto(`/deals/${third.id}`)
  await expect(page.getByRole('region', { name: 'Activity' })).toContainText(
    'Moved from New to Qualified',
  )
})

test('drag by keyboard, and open a card by click or Enter', async ({ page }) => {
  await setUp(page, ['Key one', 'Key two'])
  await page.goto('/pipeline')

  const press = async (key: string) => {
    await page.keyboard.press(key)
    await page.waitForTimeout(250) // dnd-kit measures between key presses
  }
  await card(page, 'Key two').focus()
  await press('Space')
  await press('ArrowDown')
  let response = saved(page)
  await press('Space')
  await response
  await page.reload()
  await expect(card(page, 'Key one')).toBeVisible()
  expect((await names(page, 'new')).slice(0, 2)).toEqual(['Key one', 'Key two'])

  await card(page, 'Key one').focus()
  await press('Space')
  await press('ArrowRight')
  response = saved(page)
  await press('Space')
  await response
  await page.reload()
  await expect(column(page, 'Qualified').getByRole('button', { name: 'Key one' })).toBeVisible()

  await card(page, 'Key one').click()
  await expect(page.getByRole('heading', { name: 'Key one' })).toBeVisible()
  await page.goto('/pipeline')
  await card(page, 'Key two').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Key two' })).toBeVisible()
})

test('add in a column, late cards and the See all link', async ({ page }) => {
  await setUp(page, ['Overdue card'], { close_date: '2020-01-01' })
  await page.goto('/pipeline')
  await expect(card(page, 'Overdue card')).toContainText('Late, was due Jan 1, 2020')

  await page.getByRole('button', { name: 'Add a deal at Proposal' }).click()
  const form = page.getByRole('dialog', { name: 'Add deal' })
  await expect(form.getByLabel('Stage')).toHaveValue('proposal')
  await form.getByLabel('Name').fill('Added in a column')
  await form.getByLabel('Organization').selectOption({ label: 'Harborline Freight' })
  await form.getByLabel('Value (USD)').fill('700')
  await form.getByLabel('Close date').fill('2030-01-01')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(column(page, 'Proposal').getByRole('button').nth(1)).toContainText(
    'Added in a column',
  )

  await column(page, 'Won').getByRole('link', { name: 'See all' }).click()
  await expect(page).toHaveURL(/\/deals\?stage=won/)
  await expect(page.getByRole('button', { name: 'Won', pressed: true })).toBeVisible()
})

test('reopening a won deal opens its edit form', async ({ page }) => {
  const [deal] = await setUp(page, ['Reopen me'])
  await page.request.patch(`/api/deals/${deal.id}`, { data: { stage: 'won' } })
  await page.goto('/pipeline')
  await expect(card(page, 'Reopen me')).toBeVisible()
  const target = await names(page, 'negotiation')
  await drag(page, 'Reopen me', card(page, target[0]!))

  const form = page.getByRole('dialog', { name: 'Edit deal' })
  await expect(form.getByLabel('Close date')).toBeFocused()
  await form.getByRole('button', { name: 'Cancel' }).click()
  await page.reload()
  await expect(
    column(page, 'Negotiation').getByRole('button', { name: 'Reopen me' }),
  ).toBeVisible()
})

test('a failed save puts the card back', async ({ page, allowedErrors }) => {
  allowedErrors.push(/500 \(Internal Server Error\).*\/move/)
  await setUp(page, ['Stays put'])
  await page.goto('/pipeline')
  await expect(card(page, 'Stays put')).toBeVisible()
  await page.route('**/api/deals/*/move', (route) =>
    route.fulfill({ status: 500, json: { detail: 'Please try again.' } }),
  )
  const qualified = await names(page, 'qualified')
  await drag(page, 'Stays put', card(page, qualified[0]!))

  await expect(page.getByText('The move was not saved.')).toBeVisible()
  await expect(column(page, 'New').getByRole('button', { name: 'Stays put' })).toBeVisible()
  await expect(card(page, 'Stays put')).toContainText('10%')
})
