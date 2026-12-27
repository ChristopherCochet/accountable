import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { expect, test } from './fixtures'

/**
 * Pictures of every screen for the check by eye, in screenshots/.
 * It also checks contrast and labels, and that no page scrolls sideways.
 */
test.beforeAll(() => {
  // Fresh sample data, so the pictures are not full of test records.
  const seed = spawnSync('uv', ['run', '--directory', 'backend', 'python', '-m', 'app.seed'], {
    env: { ...process.env, ACCOUNTABLE_DB: path.resolve('backend/data/e2e.db') },
  })
  expect(seed.status).toBe(0)
})

async function firstId(page: Page, area: string): Promise<number> {
  const list = await (await page.request.get(`/api/${area}`)).json()
  return list[0].id
}

async function ready(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
}

async function accessibilityProblems(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  return result.violations.map(
    (v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`,
  )
}

const SCREENS: Record<string, string | ((page: Page) => Promise<string>)> = {
  dashboard: '/',
  organizations: '/organizations',
  organization: async (page) => `/organizations/${await firstId(page, 'organizations')}`,
  contacts: '/contacts',
  contact: async (page) => `/contacts/${await firstId(page, 'contacts')}`,
  deals: '/deals',
  deal: async (page) => `/deals/${await firstId(page, 'deals')}`,
  pipeline: '/pipeline',
}

// One test for each screen, so each gets a fresh tab.
for (const [name, target] of Object.entries(SCREENS)) {
  test(`${name} at three widths`, async ({ page }) => {
    const url = typeof target === 'string' ? target : await target(page)
    for (const width of [1440, 1280, 1024]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(url)
      await ready(page)
      await page.screenshot({
        path: `screenshots/${name}-${width}.png`,
        fullPage: true,
        animations: 'disabled',
      })
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect.soft(overflow, `${name} at ${width} scrolls sideways`).toBe(0)
      if (width === 1440) {
        expect.soft(await accessibilityProblems(page), name).toEqual([])
      }
    }
  })
}

test('the form panel and delete dialog', async ({ page }) => {
  await page.goto('/deals')
  await ready(page)
  for (const [name, button] of [
    ['form', 'Add deal'],
    ['delete', 'Delete Warehouse scanners'],
  ]) {
    await page.getByRole('button', { name: button, exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.screenshot({ path: `screenshots/${name}.png`, animations: 'disabled' })
    expect.soft(await accessibilityProblems(page), name).toEqual([])
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})
