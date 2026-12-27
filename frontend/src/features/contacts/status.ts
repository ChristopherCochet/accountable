import type { ContactStatus } from '../../api/types'

export const STATUS_NAMES: Record<ContactStatus, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
}

export const CONTACT_DELETE_NOTE = 'Deals are kept, without a main contact.'
