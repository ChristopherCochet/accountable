import type { ContactStatus } from '../../api/types'
import { STATUS_NAMES } from './status'

const COLORS: Record<ContactStatus, string> = {
  lead: 'bg-coral/30',
  qualified: 'bg-marigold/40',
  customer: 'bg-green/30',
}

export function StatusBadge({ status }: { status: ContactStatus }) {
  return <span className={`badge text-ink ${COLORS[status]}`}>{STATUS_NAMES[status]}</span>
}
