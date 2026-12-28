import { z } from 'zod'
import { isOpen, STAGES } from '../../rules'
import type { Stage } from '../../api/types'
import { requiredName } from '../organizations/schema'

const wholeNumber = (message: string, max: number) =>
  z
    .string()
    .transform((value) => value.replaceAll(',', '').trim())
    .refine((value) => /^\d+$/.test(value) && Number(value) <= max, message)
    .transform(Number)

export const dealSchema = z
  .object({
    name: requiredName,
    organization_id: z.string().min(1, 'Choose an organization').transform(Number),
    contact_id: z.string().transform((value) => (value ? Number(value) : null)),
    stage: z.enum(STAGES as [Stage, ...Stage[]]),
    value: wholeNumber('Enter a whole number of dollars, 0 or more', 1_000_000_000_000),
    probability: wholeNumber('Enter a whole number from 0 to 100', 100),
    close_date: z.iso.date('Enter a close date'),
  })
  // Won and Lost have a fixed probability, so it is not sent.
  .transform(({ probability, ...deal }) => (isOpen(deal.stage) ? { ...deal, probability } : deal))

/** What the fields hold, and what is sent. */
export type DealValues = z.input<typeof dealSchema>
export type DealSaved = z.output<typeof dealSchema>
