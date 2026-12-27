import { Link, useNavigate, useParams } from 'react-router'
import type { Organization } from '../../api/types'
import { DeleteDialog } from '../../components/DeleteDialog'
import { LoadError, Loading } from '../../components/Loading'
import { RecordHeader } from '../../components/RecordHeader'
import { Related } from '../../components/Related'
import { useDialogs } from '../../components/useDialogs'
import { STATUS_NAMES } from '../contacts/status'
import { RelatedDeals } from '../deals/RelatedDeals'
import { RecordTimeline } from '../activities/RecordTimeline'
import { useOrganization } from './hooks'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationPage() {
  const id = Number(useParams().id)
  const organization = useOrganization(id)
  const dialogs = useDialogs<Organization>()
  const navigate = useNavigate()

  if (organization.isPending) return <Loading />
  if (organization.isError) return <LoadError message={organization.error.message} />
  const record = organization.data

  return (
    <div className="grid gap-5">
      <div>
        <RecordHeader
          title={record.name}
          back={{ to: '/organizations', label: 'Organizations' }}
          fields={[
            [
              'Website',
              record.website && (
                <a className="link" href={record.website} target="_blank" rel="noreferrer">
                  {record.website}
                </a>
              ),
            ],
            ['Industry', record.industry],
            ['Notes', record.notes],
          ]}
          onEdit={() => dialogs.edit(record)}
          onDelete={() => dialogs.remove(record)}
        />
      </div>
      <Related
        title="Contacts"
        empty="No contacts yet."
        items={record.contacts.map((contact) => ({
          key: contact.id,
          main: (
            <Link className="link" to={`/contacts/${contact.id}`}>
              {contact.name}
            </Link>
          ),
          details: [contact.job_title, STATUS_NAMES[contact.status]],
        }))}
      />
      <RelatedDeals deals={record.deals} />
      <RecordTimeline area="organizations" id={id} />
      {dialogs.editing && <OrganizationForm organization={record} onClose={dialogs.close} />}
      {dialogs.deleting && (
        <DeleteDialog
          area="organizations"
          record={record}
          onClose={dialogs.close}
          onDeleted={() => navigate('/organizations')}
        />
      )}
    </div>
  )
}
