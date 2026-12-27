import type { ColumnDef } from '@tanstack/react-table'
import { Link } from 'react-router'
import type { Contact } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import { DeleteDialog } from '../../components/DeleteDialog'
import { FilterBar } from '../../components/FilterBar'
import { LoadError, Loading } from '../../components/Loading'
import { PageHeader } from '../../components/PageHeader'
import { useDialogs } from '../../components/useDialogs'
import { useUrlFilter } from '../../components/useUrlFilter'
import { ContactForm } from './ContactForm'
import { useContacts } from './hooks'
import { CONTACT_DELETE_NOTE, STATUS_NAMES } from './status'
import { StatusBadge } from './StatusBadge'

const columns: ColumnDef<Contact>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => (
      <Link
        className="link"
        to={`/contacts/${row.original.id}`}
        onClick={(event) => event.stopPropagation()}
      >
        {row.original.name}
      </Link>
    ),
  },
  { accessorKey: 'organization_name', header: 'Organization' },
  { id: 'job_title', header: 'Job title', accessorFn: (row) => row.job_title ?? '' },
  {
    id: 'email',
    header: 'Email',
    accessorFn: (row) => row.email ?? '',
    // Long addresses wrap before the @, so the table fits a narrow window.
    cell: ({ row }) => {
      const [local, domain] = (row.original.email ?? '').split('@')
      return (
        <span className="[overflow-wrap:anywhere]">
          {local}
          {domain && (
            <>
              <wbr />@{domain}
            </>
          )}
        </span>
      )
    },
  },
  {
    id: 'phone',
    header: 'Phone',
    accessorFn: (row) => row.phone ?? '',
    cell: ({ row }) => <span className="num">{row.original.phone}</span>,
  },
  {
    id: 'status',
    header: 'Status',
    accessorFn: (row) => STATUS_NAMES[row.status],
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
]

export function ContactList() {
  const [status, setStatus] = useUrlFilter('status', STATUS_NAMES)
  const contacts = useContacts(status)
  const dialogs = useDialogs<Contact>()

  return (
    <>
      <PageHeader title="Contacts" />
      {contacts.isError && <LoadError message={contacts.error.message} />}
      {contacts.isPending && <Loading />}
      {contacts.data && (
        <DataTable
          columns={columns}
          rows={contacts.data}
          noun="contacts"
          addLabel="Add contact"
          onAdd={dialogs.add}
          onEdit={dialogs.edit}
          onDelete={dialogs.remove}
          rowName={(row) => row.name}
          rowHref={(row) => `/contacts/${row.id}`}
          filters={
            <FilterBar label="Status" options={STATUS_NAMES} value={status} onChange={setStatus} />
          }
        />
      )}
      {dialogs.editing && (
        <ContactForm
          contact={dialogs.editing === 'new' ? undefined : dialogs.editing}
          onClose={dialogs.close}
        />
      )}
      {dialogs.deleting && (
        <DeleteDialog
          area="contacts"
          record={dialogs.deleting}
          note={CONTACT_DELETE_NOTE}
          onClose={dialogs.close}
        />
      )}
    </>
  )
}
