import type { ColumnDef } from '@tanstack/react-table'
import { Link } from 'react-router'
import type { Organization } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import { DeleteDialog } from '../../components/DeleteDialog'
import { LoadError, Loading } from '../../components/Loading'
import { PageHeader } from '../../components/PageHeader'
import { useDialogs } from '../../components/useDialogs'
import { useOrganizations } from './hooks'
import { OrganizationForm } from './OrganizationForm'

const columns: ColumnDef<Organization>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => (
      <Link
        className="link"
        to={`/organizations/${row.original.id}`}
        onClick={(event) => event.stopPropagation()}
      >
        {row.original.name}
      </Link>
    ),
  },
  { id: 'industry', header: 'Industry', accessorFn: (row) => row.industry ?? '' },
  { id: 'website', header: 'Website', accessorFn: (row) => row.website ?? '' },
  { accessorKey: 'contact_count', header: 'Contacts', meta: { numeric: true } },
  { accessorKey: 'deal_count', header: 'Deals', meta: { numeric: true } },
]

export function OrganizationList() {
  const organizations = useOrganizations()
  const dialogs = useDialogs<Organization>()

  return (
    <>
      <PageHeader title="Organizations" />
      {organizations.isError && <LoadError message={organizations.error.message} />}
      {organizations.isPending && <Loading />}
      {organizations.data && (
        <DataTable
          columns={columns}
          rows={organizations.data}
          noun="organizations"
          addLabel="Add organization"
          onAdd={dialogs.add}
          onEdit={dialogs.edit}
          onDelete={dialogs.remove}
          rowName={(row) => row.name}
          rowHref={(row) => `/organizations/${row.id}`}
        />
      )}
      {dialogs.editing && (
        <OrganizationForm
          organization={dialogs.editing === 'new' ? undefined : dialogs.editing}
          onClose={dialogs.close}
        />
      )}
      {dialogs.deleting && (
        <DeleteDialog area="organizations" record={dialogs.deleting} onClose={dialogs.close} />
      )}
    </>
  )
}
