import { Link, useNavigate, useParams } from 'react-router'
import type { Contact } from '../../api/types'
import { DeleteDialog } from '../../components/DeleteDialog'
import { LoadError, Loading } from '../../components/Loading'
import { RecordHeader } from '../../components/RecordHeader'
import { useDialogs } from '../../components/useDialogs'
import { RelatedDeals } from '../deals/RelatedDeals'
import { RecordTimeline } from '../activities/RecordTimeline'
import { ContactForm } from './ContactForm'
import { useContact } from './hooks'
import { CONTACT_DELETE_NOTE } from './status'
import { StatusBadge } from './StatusBadge'

export function ContactPage() {
  const id = Number(useParams().id)
  const contact = useContact(id)
  const dialogs = useDialogs<Contact>()
  const navigate = useNavigate()

  if (contact.isPending) return <Loading />
  if (contact.isError) return <LoadError message={contact.error.message} />
  const record = contact.data

  return (
    <div className="grid gap-5">
      <div>
        <RecordHeader
          title={record.name}
          back={{ to: '/contacts', label: 'Contacts' }}
          fields={[
            [
              'Organization',
              <Link className="link" to={`/organizations/${record.organization_id}`}>
                {record.organization_name}
              </Link>,
            ],
            ['Status', <StatusBadge status={record.status} />],
            ['Job title', record.job_title],
            ['Email', record.email],
            ['Phone', record.phone],
          ]}
          onEdit={() => dialogs.edit(record)}
          onDelete={() => dialogs.remove(record)}
        />
      </div>
      <RelatedDeals deals={record.deals} />
      <RecordTimeline area="contacts" id={id} />
      {dialogs.editing && <ContactForm contact={record} onClose={dialogs.close} />}
      {dialogs.deleting && (
        <DeleteDialog
          area="contacts"
          record={record}
          note={CONTACT_DELETE_NOTE}
          onClose={dialogs.close}
          onDeleted={() => navigate('/contacts')}
        />
      )}
    </div>
  )
}
