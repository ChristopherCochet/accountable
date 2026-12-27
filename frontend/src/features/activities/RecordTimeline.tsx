import type { Activity } from '../../api/types'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { LoadError, Loading } from '../../components/Loading'
import { useDialogs } from '../../components/useDialogs'
import { ActivityForm } from './ActivityForm'
import { useDeleteActivity, useFollowUpDone, useTimeline } from './hooks'
import { Timeline } from './Timeline'

/** The activity panel on a detail page. The organization's combined one is read only. */
export function RecordTimeline({
  area,
  id,
}: {
  area: 'organizations' | 'contacts' | 'deals'
  id: number
}) {
  const timeline = useTimeline(area, id)
  const dialogs = useDialogs<Activity>()
  const done = useFollowUpDone()
  const remove = useDeleteActivity()
  const record =
    area === 'contacts' ? { contact_id: id } : area === 'deals' ? { deal_id: id } : null

  // Entries about this very record do not need to name it.
  const showAbout = (entry: Activity) =>
    area === 'organizations' || (area === 'contacts' && entry.contact_id !== id)

  return (
    <section className="panel" aria-label="Activity">
      <div className="mb-3 flex items-center justify-between">
        <h2>Activity</h2>
        {record && (
          <button type="button" className="btn-primary" onClick={dialogs.add}>
            Log activity
          </button>
        )}
      </div>
      {timeline.isPending && <Loading rows={3} />}
      {timeline.isError && <LoadError message={timeline.error.message} />}
      {timeline.data && (
        <Timeline
          entries={timeline.data}
          showAbout={showAbout}
          actions={
            record
              ? {
                  onEdit: dialogs.edit,
                  onDelete: dialogs.remove,
                  onDone: (entry, value) => done.mutate({ id: entry.id, done: value }),
                }
              : undefined
          }
        />
      )}
      {record && dialogs.editing && (
        <ActivityForm
          activity={dialogs.editing === 'new' ? undefined : dialogs.editing}
          record={record}
          onClose={dialogs.close}
        />
      )}
      {dialogs.deleting && (
        <ConfirmDelete
          name="this activity"
          impact={{ contacts: 0, deals: 0, activities: 0 }}
          busy={remove.isPending}
          onCancel={dialogs.close}
          onConfirm={() => remove.mutate(dialogs.deleting!.id, { onSuccess: dialogs.close })}
        />
      )}
    </section>
  )
}
