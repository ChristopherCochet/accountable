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

test('emails only wrap before the @, and the table fits a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await page.goto('/contacts')
  await expect(page.getByRole('link', { name: 'Priya Lindqvist' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  const result = await page.locator('tbody td:nth-child(4)').evaluateAll((cells) => {
    // The addresses where the name or the domain is spread over more than one line.
    const broken = cells.filter((cell) => {
      const lines = [new Set<number>(), new Set<number>()]
      let part = 0
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (let i = 0; i < node.textContent!.length; i++) {
          if (node.textContent![i] === '@') part = 1
          const range = document.createRange()
          range.setStart(node, i)
          range.setEnd(node, i + 1)
          lines[part].add(Math.round(range.getBoundingClientRect().top))
        }
      }
      return lines.some((tops) => tops.size > 1)
    })
    const scroller = cells[0].closest('table')!.parentElement!
    return {
      broken: broken.map((cell) => cell.textContent),
      overflow: scroller.scrollWidth - scroller.clientWidth,
    }
  })
  expect(result).toEqual({ broken: [], overflow: 0 })
})
