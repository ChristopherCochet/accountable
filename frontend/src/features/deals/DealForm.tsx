import { zodResolver } from '@hookform/resolvers/zod'
import { useRef } from 'react'
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import type { Contact, Deal, Organization, Stage } from '../../api/types'
import { Field } from '../../components/Field'
import { FormPanel } from '../../components/FormPanel'
import { useSaveForm } from '../../components/useSaveForm'
import { toIsoDate } from '../../format'
import { DEFAULT_PROBABILITY, isOpen, STAGE_NAMES, STAGES } from '../../rules'
import { useContacts } from '../contacts/hooks'
import { useOrganizations } from '../organizations/hooks'
import { useSaveDeal } from './hooks'
import { dealSchema, type DealSaved, type DealValues } from './schema'

interface Props {
  deal?: Deal
  /** The stage a new deal starts at, when added from a board column. */
  stage?: Stage
  /** Open at the close date, after a won or lost deal is reopened. */
  focusCloseDate?: boolean
  onClose: () => void
}

export function DealForm(props: Props) {
  // Wait for the choices, so the selects can show the current ones.
  const organizations = useOrganizations()
  const contacts = useContacts()
  if (!organizations.data || !contacts.data) return null
  return <Fields {...props} organizations={organizations.data} contacts={contacts.data} />
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)

function startingValues(deal: Deal | undefined, startStage: Stage) {
  return {
    name: deal?.name ?? '',
    organization_id: String(deal?.organization_id ?? ''),
    contact_id: String(deal?.contact_id ?? ''),
    stage: deal?.stage ?? startStage,
    value: deal ? String(deal.value) : '',
    probability: String(deal?.probability ?? DEFAULT_PROBABILITY[startStage]),
    close_date: deal?.close_date ?? '',
  }
}

/** Shows what the stage rules will do, before saving. */
function useStageRules(form: UseFormReturn<DealValues, unknown, DealSaved>, deal?: Deal) {
  // The close date from before closing filled in today, to give back on reopening.
  const replacedDate = useRef<string | null>(null)

  // Closing fills in today. Otherwise a date typed by the user is left alone.
  const followCloseDate = (next: Stage) => {
    const today = toIsoDate(new Date())
    const current = form.getValues('close_date')
    if (next !== deal?.stage && !isOpen(next)) {
      replacedDate.current ??= current
      form.setValue('close_date', today)
    } else if (replacedDate.current !== null) {
      if (current === today) form.setValue('close_date', replacedDate.current)
      replacedDate.current = null
    }
  }

  return (next: Stage) => {
    const unchanged = next === deal?.stage
    const probability = unchanged ? deal.probability : DEFAULT_PROBABILITY[next]
    form.setValue('probability', String(probability))
    if (deal) followCloseDate(next)
  }
}

function Fields({
  deal,
  stage: startStage = 'new',
  focusCloseDate,
  onClose,
  organizations,
  contacts,
}: Props & { organizations: Organization[]; contacts: Contact[] }) {
  const form = useForm({
    resolver: zodResolver(dealSchema),
    defaultValues: startingValues(deal, startStage),
  })
  const save = useSaveDeal(deal?.id)
  const { submit, error, saving } = useSaveForm(form, save.mutateAsync, onClose)
  const { errors } = form.formState
  const [organizationId, stage] = useWatch({
    control: form.control,
    name: ['organization_id', 'stage'],
  })

  const followStage = useStageRules(form, deal)

  return (
    <FormPanel
      title={deal ? 'Edit deal' : 'Add deal'}
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      error={error}
    >
      <Field label="Name" error={errors.name?.message}>
        {(props) => <input className="input" {...props} {...form.register('name')} />}
      </Field>
      <Field label="Organization" error={errors.organization_id?.message}>
        {(props) => (
          <select
            className="input"
            {...props}
            {...form.register('organization_id', {
              onChange: () => form.setValue('contact_id', ''),
            })}
          >
            <option value="">Choose…</option>
            {[...organizations].sort(byName).map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Main contact" error={errors.contact_id?.message}>
        {(props) => (
          <select className="input" {...props} {...form.register('contact_id')}>
            <option value="">None</option>
            {contacts
              .filter((contact) => String(contact.organization_id) === organizationId)
              .sort(byName)
              .map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.name}
                </option>
              ))}
          </select>
        )}
      </Field>
      <Field label="Stage" error={errors.stage?.message}>
        {(props) => (
          <select
            className="input"
            {...props}
            {...form.register('stage', {
              onChange: (event) => followStage(event.target.value as Stage),
            })}
          >
            {STAGES.map((value) => (
              <option key={value} value={value}>
                {STAGE_NAMES[value]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Value (USD)" error={errors.value?.message}>
        {(props) => (
          <input className="input num" inputMode="numeric" {...props} {...form.register('value')} />
        )}
      </Field>
      <Field label="Probability (%)" error={errors.probability?.message}>
        {(props) => (
          <input
            className="input num read-only:bg-page"
            inputMode="numeric"
            readOnly={!isOpen(stage)}
            {...props}
            {...form.register('probability')}
          />
        )}
      </Field>
      <Field label="Close date" error={errors.close_date?.message}>
        {(props) => (
          <input
            type="date"
            className="input"
            data-autofocus={focusCloseDate || undefined}
            {...props}
            {...form.register('close_date')}
          />
        )}
      </Field>
    </FormPanel>
  )
}
