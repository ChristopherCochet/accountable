import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Link } from 'react-router'
import type { Deal, Stage } from '../../api/types'
import { Money } from '../../components/Money'
import { isOpen, STAGE_NAMES } from '../../rules'
import { STAGE_STYLES } from '../deals/stageStyles'
import { CLOSED_DAYS, columnTotals } from './board'
import { DealCard } from './DealCard'

export function Column({
  stage,
  totals,
  cards,
  onAdd,
  onOpen,
}: {
  stage: Stage
  totals: ReturnType<typeof columnTotals>
  cards: Deal[]
  onAdd: (stage: Stage) => void
  onOpen: (deal: Deal) => void
}) {
  const { setNodeRef } = useDroppable({ id: stage })
  const name = STAGE_NAMES[stage]

  return (
    <section aria-label={name} className="flex min-w-0 flex-col">
      <header className={`mb-2 rounded-xl p-3 ${STAGE_STYLES[stage].header}`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold">
            {name} <span className="font-medium">{totals.count}</span>
          </h2>
          <button
            type="button"
            aria-label={`Add a deal at ${name}`}
            className="size-7 rounded-md bg-white/85 text-lg leading-none text-ink"
            onClick={() => onAdd(stage)}
          >
            +
          </button>
        </div>
        <p className="text-[17px] font-bold">
          <Money value={totals.value} />
        </p>
        <p className="text-[13px]">
          Expected <Money value={totals.expected} />
        </p>
        {!isOpen(stage) && <p className="text-[13px] font-semibold">Last {CLOSED_DAYS} days</p>}
      </header>
      <SortableContext
        id={stage}
        items={cards.map((deal) => deal.id)}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          data-testid={`cards-${stage}`}
          className="grid min-h-40 flex-1 content-start gap-1.5"
        >
          {cards.map((deal) => (
            <DealCard key={deal.id} deal={deal} onOpen={onOpen} />
          ))}
        </div>
      </SortableContext>
      {!isOpen(stage) && (
        <Link className="link mt-2 text-center text-quiet" to={`/deals?stage=${stage}`}>
          See all
        </Link>
      )}
    </section>
  )
}
