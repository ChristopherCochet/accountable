import { Link, useNavigate, useParams } from 'react-router'
import type { Deal } from '../../api/types'
import { DeleteDialog } from '../../components/DeleteDialog'
import { LoadError, Loading } from '../../components/Loading'
import { Money } from '../../components/Money'
import { RecordHeader } from '../../components/RecordHeader'
import { useDialogs } from '../../components/useDialogs'
import { RecordTimeline } from '../activities/RecordTimeline'
import { CloseDate } from './CloseDate'
import { DealForm } from './DealForm'
import { useDeal } from './hooks'
import { StageBadge } from './StageBadge'

export function DealPage() {
  const id = Number(useParams().id)
  const deal = useDeal(id)
  const dialogs = useDialogs<Deal>()
  const navigate = useNavigate()

  if (deal.isPending) return <Loading />
  if (deal.isError) return <LoadError message={deal.error.message} />
  const record = deal.data

  return (
    <div className="grid gap-5">
      <div>
        <RecordHeader
          title={record.name}
          back={{ to: '/deals', label: 'Deals' }}
          fields={[
            [
              'Organization',
              <Link className="link" to={`/organizations/${record.organization_id}`}>
                {record.organization_name}
              </Link>,
            ],
            [
              'Main contact',
              record.contact_id && (
                <Link className="link" to={`/contacts/${record.contact_id}`}>
                  {record.contact_name}
                </Link>
              ),
            ],
            ['Stage', <StageBadge stage={record.stage} />],
            ['Value', <Money value={record.value} />],
            ['Probability', <span className="num">{record.probability}%</span>],
            ['Close date', <CloseDate deal={record} />],
          ]}
          onEdit={() => dialogs.edit(record)}
          onDelete={() => dialogs.remove(record)}
        />
      </div>
      <RecordTimeline area="deals" id={id} />
      {dialogs.editing && <DealForm deal={record} onClose={dialogs.close} />}
      {dialogs.deleting && (
        <DeleteDialog
          area="deals"
          record={record}
          onClose={dialogs.close}
          onDeleted={() => navigate('/deals')}
        />
      )}
    </div>
  )
}
