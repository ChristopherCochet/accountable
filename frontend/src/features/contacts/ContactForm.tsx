import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { Contact, Organization } from '../../api/types'
import { Field } from '../../components/Field'
import { FormPanel } from '../../components/FormPanel'
import { useSaveForm } from '../../components/useSaveForm'
import { useOrganizations } from '../organizations/hooks'
import { useSaveContact } from './hooks'
import { contactSchema } from './schema'
import { STATUS_NAMES } from './status'

interface Props {
  contact?: Contact
  onClose: () => void
}

export function ContactForm(props: Props) {
  // Wait for the choices, so the select can show the current one.
  const organizations = useOrganizations()
  if (!organizations.data) return null
  return <Fields {...props} organizations={organizations.data} />
}

function startingValues(contact?: Contact) {
  return {
    name: contact?.name ?? '',
    organization_id: String(contact?.organization_id ?? ''),
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    job_title: contact?.job_title ?? '',
    status: contact?.status ?? 'lead',
  }
}

function Fields({ contact, onClose, organizations }: Props & { organizations: Organization[] }) {
  const form = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: startingValues(contact),
  })
  const save = useSaveContact(contact?.id)
  const { submit, error, saving } = useSaveForm(form, save.mutateAsync, onClose)
  const { errors } = form.formState

  return (
    <FormPanel
      title={contact ? 'Edit contact' : 'Add contact'}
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
          <select className="input" {...props} {...form.register('organization_id')}>
            <option value="">Choose…</option>
            {[...organizations]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
          </select>
        )}
      </Field>
      <Field label="Email" error={errors.email?.message}>
        {(props) => <input type="email" className="input" {...props} {...form.register('email')} />}
      </Field>
      <Field label="Phone" error={errors.phone?.message}>
        {(props) => <input type="tel" className="input" {...props} {...form.register('phone')} />}
      </Field>
      <Field label="Job title" error={errors.job_title?.message}>
        {(props) => <input className="input" {...props} {...form.register('job_title')} />}
      </Field>
      <Field label="Status" error={errors.status?.message}>
        {(props) => (
          <select className="input" {...props} {...form.register('status')}>
            {Object.entries(STATUS_NAMES).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        )}
      </Field>
    </FormPanel>
  )
}
