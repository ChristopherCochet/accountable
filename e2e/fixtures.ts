import { expect, test as base } from '@playwright/test'

/** Every test fails on a browser console error or a request to an outside server. */
export const test = base.extend<{ allowedErrors: RegExp[]; guard: void }>({
  allowedErrors: async ({}, use) => use([]),
  guard: [
    async ({ page, allowedErrors }, use) => {
      const problems: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(`${message.text()} ${message.location().url}`)
      })
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (url.protocol.startsWith('http') && url.hostname !== 'localhost') {
          problems.push(`outside request: ${request.url()}`)
        }
      })
      await use()
      expect(problems.filter((p) => !allowedErrors.some((ok) => ok.test(p)))).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
