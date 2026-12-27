import { z } from 'zod'
import { requiredName } from '../organizations/schema'

export const contactSchema = z.object({
  name: requiredName,
  organization_id: z.string().min(1, 'Choose an organization').transform(Number),
  email: z
    .string()
    .trim()
    .refine((value) => value === '' || z.email().safeParse(value).success, {
      message: 'Enter a valid email address',
    }),
  phone: z.string().trim(),
  job_title: z.string().trim(),
  status: z.enum(['lead', 'qualified', 'customer']),
})
