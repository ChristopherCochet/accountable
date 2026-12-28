import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { Activity } from '../../api/types'
import { Field } from '../../components/Field'
import { FormPanel } from '../../components/FormPanel'
import { useSaveForm } from '../../components/useSaveForm'
import { toIsoDateTime } from '../../format'
import { useSaveActivity } from './hooks'
import { isSystem, KIND_NAMES, type UserKind } from './kinds'
import { activitySchema } from './schema'

/** What the form starts with: the entry being edited, or a new note made now. */
function startingValues(activity?: Activity) {
  return {
    kind: activity && !isSystem(activity.kind) ? (activity.kind as UserKind) : 'note',
    description: activity?.description ?? '',
    occurred_at: activity?.occurred_at.slice(0, 16) ?? toIsoDateTime(new Date()),
    follow_up_date: activity?.follow_up_date ?? '',
  }
}

export function ActivityForm({
  activity,
  record,
  onClose,
}: {
  activity?: Activity
  /** What a new entry is about. */
  record: { contact_id: number } | { deal_id: number }
  onClose: () => void
}) {
  const form = useForm({
    resolver: zodResolver(activitySchema),
    defaultValues: startingValues(activity),
  })
  const save = useSaveActivity(activity?.id)
  const { submit, error, saving } = useSaveForm(
    form,
    (values) => save.mutateAsync(activity ? values : { ...values, ...record }),
    onClose,
  )
  const { errors } = form.formState

  return (
    <FormPanel
      title={activity ? 'Edit activity' : 'Log activity'}
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      error={error}
    >
      <Field label="Type" error={errors.kind?.message}>
        {(props) => (
          <select className="input" {...props} {...form.register('kind')}>
            {(['note', 'call', 'email'] as const).map((kind) => (
              <option key={kind} value={kind}>
                {KIND_NAMES[kind]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Description" error={errors.description?.message}>
        {(props) => (
          <textarea className="input" rows={4} {...props} {...form.register('description')} />
        )}
      </Field>
      <Field label="When" error={errors.occurred_at?.message}>
        {(props) => (
          <input
            type="datetime-local"
            className="input"
            {...props}
            {...form.register('occurred_at')}
          />
        )}
      </Field>
      <Field label="Follow-up date (optional)" error={errors.follow_up_date?.message}>
        {(props) => (
          <input type="date" className="input" {...props} {...form.register('follow_up_date')} />
        )}
      </Field>
    </FormPanel>
  )
}
