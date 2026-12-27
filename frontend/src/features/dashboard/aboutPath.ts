import type { Activity } from '../../api/types'

/** The page of the contact or deal an entry is about. */
export const aboutPath = (entry: Activity) =>
  entry.contact_id ? `/contacts/${entry.contact_id}` : `/deals/${entry.deal_id}`
