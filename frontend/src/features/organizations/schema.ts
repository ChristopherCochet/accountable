import { z } from 'zod'

export const requiredName = z
  .string()
  .trim()
  .min(1, 'Enter a name')
  .max(120, 'Use at most 120 characters')

/** The same rule as the backend: http or https, with https:// added if missing. */
function isWebAddress(value: string) {
  if (value === '') return true
  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`)
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      url.hostname.includes('.') &&
      !url.username &&
      !/\s/.test(value)
    )
  } catch {
    return false
  }
}

export const organizationSchema = z.object({
  name: requiredName,
  website: z.string().trim().refine(isWebAddress, 'Enter a web address, such as example.com'),
  industry: z.string().trim(),
  notes: z.string().trim(),
})
