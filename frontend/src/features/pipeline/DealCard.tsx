import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Deal } from '../../api/types'
import { Money } from '../../components/Money'
import { formatDate, toIsoDate } from '../../format'
import { isLate, isOpen } from '../../rules'
import { STAGE_STYLES } from '../deals/stageStyles'

/** Drag by the whole card. A click or Enter opens the deal. */
export function DealCard({ deal, onOpen }: { deal: Deal; onOpen: (deal: Deal) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
  })
  const open = isOpen(deal.stage)
  const late = isLate(deal.stage, deal.close_date, toIsoDate(new Date()))

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-label={deal.name}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`cursor-grab touch-none rounded-[10px] px-3 ${open ? 'py-2.5' : 'py-2'} ${
        late ? 'bg-alert-pale' : 'bg-white'
      } ${isDragging ? 'opacity-60 shadow-lg' : ''}`}
      onClick={() => onOpen(deal)}
      onKeyDown={(event) => {
        if (event.code === 'Enter' && !isDragging) onOpen(deal)
        else listeners?.onKeyDown?.(event)
      }}
    >
      <p className="leading-snug font-semibold">{deal.name}</p>
      <p className="text-quiet">{deal.organization_name}</p>
      <div className="mt-1 flex items-baseline justify-between gap-2 text-[13px]">
        <span className="font-semibold">
          <Money value={deal.value} />
        </span>
        <span className="num">{deal.probability}%</span>
      </div>
      <p className={`mt-1 text-[13px] ${late ? 'font-semibold text-alert' : 'text-quiet'}`}>
        {late ? 'Late, was due ' : open ? 'Closes ' : 'Closed '}
        {formatDate(deal.close_date)}
      </p>
      {open && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div
            className={`h-full ${STAGE_STYLES[deal.stage].bar}`}
            style={{ width: `${deal.probability}%` }}
          />
        </div>
      )}
    </div>
  )
}
