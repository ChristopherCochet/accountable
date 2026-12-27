import type { Deal } from '../../api/types'
import { formatDate, toIsoDate } from '../../format'
import { isLate } from '../../rules'

export function CloseDate({ deal }: { deal: Pick<Deal, 'stage' | 'close_date'> }) {
  const late = isLate(deal.stage, deal.close_date, toIsoDate(new Date()))
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={late ? 'num font-semibold text-alert' : 'num'}>
        {formatDate(deal.close_date)}
      </span>
      {late && <span className="badge-alert">Late</span>}
    </span>
  )
}
