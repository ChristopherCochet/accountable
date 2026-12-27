import { z } from 'zod'

export const activitySchema = z.object({
  kind: z.enum(['note', 'call', 'email']),
  description: z
    .string()
    .trim()
    .min(1, 'Enter a description')
    .max(2000, 'Use at most 2000 characters'),
  occurred_at: z.string().min(1, 'Enter when it happened'),
  follow_up_date: z.string().transform((value) => value || null),
})
