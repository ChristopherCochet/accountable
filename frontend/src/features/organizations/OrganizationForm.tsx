import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { Organization } from '../../api/types'
import { Field } from '../../components/Field'
import { FormPanel } from '../../components/FormPanel'
import { useSaveForm } from '../../components/useSaveForm'
import { useSaveOrganization } from './hooks'
import { organizationSchema } from './schema'

export function OrganizationForm({
  organization,
  onClose,
}: {
  organization?: Organization
  onClose: () => void
}) {
  const form = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
  })
  const save = useSaveOrganization(organization?.id)
  const { submit, error, saving } = useSaveForm(form, save.mutateAsync, onClose)
  const { errors } = form.formState

  return (
    <FormPanel
      title={organization ? 'Edit organization' : 'Add organization'}
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      error={error}
    >
      <Field label="Name" error={errors.name?.message}>
        {(props) => <input className="input" {...props} {...form.register('name')} />}
      </Field>
      <Field label="Website" error={errors.website?.message}>
        {(props) => <input className="input" {...props} {...form.register('website')} />}
      </Field>
      <Field label="Industry" error={errors.industry?.message}>
        {(props) => <input className="input" {...props} {...form.register('industry')} />}
      </Field>
      <Field label="Notes" error={errors.notes?.message}>
        {(props) => <textarea className="input" rows={4} {...props} {...form.register('notes')} />}
      </Field>
    </FormPanel>
  )
}
