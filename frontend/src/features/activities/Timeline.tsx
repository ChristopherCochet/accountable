import type { Activity } from '../../api/types'
import { Icon } from '../../components/icons'
import { formatDate, formatTimeAgo, toIsoDate } from '../../format'
import { isSystem, KIND_NAMES } from './kinds'

export interface TimelineActions {
  onEdit: (entry: Activity) => void
  onDelete: (entry: Activity) => void
  onDone: (entry: Activity, done: boolean) => void
}

/**
 * Entries in the order given, which the server sends newest first.
 * Without `actions` it is read only. Entries written by the app never have actions.
 */
export function Timeline({
  entries,
  actions,
  showAbout,
}: {
  entries: Activity[]
  actions?: TimelineActions
  /** Whether to say which contact or deal an entry is about. */
  showAbout: (entry: Activity) => boolean
}) {
  if (entries.length === 0) return <p className="text-quiet">No activity yet.</p>
  const today = toIsoDate(new Date())

  return (
    <ol className="grid gap-1">
      {entries.map((entry) => {
        const system = isSystem(entry.kind)
        const overdue =
          !entry.follow_up_done && !!entry.follow_up_date && entry.follow_up_date < today
        return (
          <li
            key={entry.id}
            className={`flex gap-3 rounded-xl px-3 py-2 ${system ? 'text-quiet' : 'bg-page/60'}`}
          >
            <span className="mt-0.5" title={KIND_NAMES[entry.kind]}>
              <Icon name={entry.kind} />
              <span className="sr-only">{KIND_NAMES[entry.kind]}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="break-words whitespace-pre-wrap">{entry.description}</p>
              <p className="text-[13px] text-quiet">
                {showAbout(entry) && `${entry.about_name}, `}
                {formatTimeAgo(entry.occurred_at)}
              </p>
              {entry.follow_up_date && (
                <label className="mt-1 inline-flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={entry.follow_up_done}
                    disabled={!actions}
                    onChange={(event) => actions?.onDone(entry, event.target.checked)}
                  />
                  <span className={overdue ? 'font-semibold text-alert' : ''}>
                    Follow up {formatDate(entry.follow_up_date)}
                    {entry.follow_up_done ? ', done' : overdue ? ', overdue' : ''}
                  </span>
                </label>
              )}
            </div>
            {actions && !system && (
              <div className="flex gap-1 self-start">
                <button
                  type="button"
                  className="rounded-lg px-2 py-1 font-semibold text-quiet hover:bg-white"
                  aria-label={`Edit ${entry.description}`}
                  onClick={() => actions.onEdit(entry)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="rounded-lg px-2 py-1 font-semibold text-quiet hover:bg-white"
                  aria-label={`Delete ${entry.description}`}
                  onClick={() => actions.onDelete(entry)}
                >
                  Delete
                </button>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
