import type { ColumnDef } from '@tanstack/react-table'
import { Link } from 'react-router'
import type { Deal } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import { DeleteDialog } from '../../components/DeleteDialog'
import { FilterBar } from '../../components/FilterBar'
import { LoadError, Loading } from '../../components/Loading'
import { Money } from '../../components/Money'
import { PageHeader } from '../../components/PageHeader'
import { useDialogs } from '../../components/useDialogs'
import { useUrlFilter } from '../../components/useUrlFilter'
import { formatDate, formatMoney } from '../../format'
import { STAGE_NAMES, STAGES } from '../../rules'
import { CloseDate } from './CloseDate'
import { DealForm } from './DealForm'
import { useDeals } from './hooks'
import { StageBadge } from './StageBadge'

const columns: ColumnDef<Deal>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => (
      <Link
        className="link"
        to={`/deals/${row.original.id}`}
        onClick={(event) => event.stopPropagation()}
      >
        {row.original.name}
      </Link>
    ),
  },
  { accessorKey: 'organization_name', header: 'Organization' },
  {
    // Searched by name, sorted in pipeline order.
    id: 'stage',
    header: 'Stage',
    accessorFn: (row) => STAGE_NAMES[row.stage],
    sortingFn: (a, b) => STAGES.indexOf(a.original.stage) - STAGES.indexOf(b.original.stage),
    cell: ({ row }) => <StageBadge stage={row.original.stage} />,
  },
  {
    accessorKey: 'value',
    header: 'Value',
    meta: { numeric: true, search: (row) => formatMoney(row.value) },
    cell: ({ row }) => <Money value={row.original.value} />,
  },
  {
    accessorKey: 'probability',
    header: 'Probability',
    meta: { numeric: true },
    cell: ({ row }) => <span className="num">{row.original.probability}%</span>,
  },
  {
    accessorKey: 'close_date',
    header: 'Close date',
    meta: { search: (row) => formatDate(row.close_date) },
    cell: ({ row }) => <CloseDate deal={row.original} />,
  },
]

export function DealList() {
  const [stage, setStage] = useUrlFilter('stage', STAGE_NAMES)
  const deals = useDeals()
  const dialogs = useDialogs<Deal>()

  return (
    <>
      <PageHeader title="Deals" />
      {deals.isError && <LoadError message={deals.error.message} />}
      {deals.isPending && <Loading />}
      {deals.data && (
        <DataTable
          columns={columns}
          rows={stage ? deals.data.filter((deal) => deal.stage === stage) : deals.data}
          noun="deals"
          addLabel="Add deal"
          onAdd={dialogs.add}
          onEdit={dialogs.edit}
          onDelete={dialogs.remove}
          rowName={(row) => row.name}
          rowHref={(row) => `/deals/${row.id}`}
          filters={
            <FilterBar label="Stage" options={STAGE_NAMES} value={stage} onChange={setStage} />
          }
        />
      )}
      {dialogs.editing && (
        <DealForm
          deal={dialogs.editing === 'new' ? undefined : dialogs.editing}
          onClose={dialogs.close}
        />
      )}
      {dialogs.deleting && (
        <DeleteDialog area="deals" record={dialogs.deleting} onClose={dialogs.close} />
      )}
    </>
  )
}
