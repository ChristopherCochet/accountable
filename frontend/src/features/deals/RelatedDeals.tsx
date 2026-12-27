import { Link } from 'react-router'
import type { Deal } from '../../api/types'
import { Money } from '../../components/Money'
import { Related } from '../../components/Related'
import { CloseDate } from './CloseDate'
import { StageBadge } from './StageBadge'

export function RelatedDeals({ deals }: { deals: Deal[] }) {
  return (
    <Related
      title="Deals"
      empty="No deals yet."
      items={deals.map((deal) => ({
        key: deal.id,
        main: (
          <Link className="link" to={`/deals/${deal.id}`}>
            {deal.name}
          </Link>
        ),
        details: [
          <StageBadge stage={deal.stage} />,
          <Money value={deal.value} />,
          <CloseDate deal={deal} />,
        ],
      }))}
    />
  )
}
