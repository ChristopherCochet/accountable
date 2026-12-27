import type { DeleteImpact } from '../api/types'
import { Dialog } from './Dialog'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function impactText(impact: DeleteImpact) {
  const parts = [
    impact.contacts ? plural(impact.contacts, 'contact', 'contacts') : '',
    impact.deals ? plural(impact.deals, 'deal', 'deals') : '',
    impact.activities ? plural(impact.activities, 'activity', 'activities') : '',
  ].filter(Boolean)
  if (parts.length === 0) return 'Nothing else is deleted.'
  const last = parts.pop()
  return `This also deletes ${parts.length ? `${parts.join(', ')} and ${last}` : last}.`
}

export function ConfirmDelete({
  name,
  impact,
  note,
  error,
  busy = false,
  onConfirm,
  onCancel,
}: {
  name: string
  impact: DeleteImpact | undefined
  note?: string
  error?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Dialog title={`Delete ${name}?`} onClose={onCancel}>
      <p>{impact ? impactText(impact) : 'Checking what is linked…'}</p>
      {note && <p className="mt-1 text-quiet">{note}</p>}
      {error && (
        <p role="alert" className="mt-3 font-semibold text-alert">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn-danger" disabled={!impact || busy} onClick={onConfirm}>
          Delete
        </button>
      </div>
    </Dialog>
  )
}
