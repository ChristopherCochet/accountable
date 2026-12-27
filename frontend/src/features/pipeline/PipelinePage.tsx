import {
  closestCorners,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Deal, Stage } from '../../api/types'
import { LoadError, Loading } from '../../components/Loading'
import { Money } from '../../components/Money'
import { PageHeader } from '../../components/PageHeader'
import { toIsoDate } from '../../format'
import { STAGE_NAMES, STAGES } from '../../rules'
import { DealForm } from '../deals/DealForm'
import { useDeals } from '../deals/hooks'
import { columns, columnTotals, dropPosition, isOnBoard, openTotals } from './board'
import { Column } from './Column'
import { useMoveDeal } from './hooks'

/** The visible card ids of each column, while a card is being dragged. */
type Layout = Record<Stage, number[]>

type Form = { stage: Stage } | { reopened: Deal }

export function PipelinePage() {
  const deals = useDeals()
  const move = useMoveDeal()
  const navigate = useNavigate()
  const [dragged, setDragged] = useState<Layout | null>(null)
  const [form, setForm] = useState<Form | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Space picks up and drops. Enter is left free to open the deal.
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  if (deals.isPending) return <Loading />
  if (deals.isError) return <LoadError message={deals.error.message} />

  const today = toIsoDate(new Date())
  const full = columns(deals.data)
  const byId = new Map(deals.data.map((deal) => [deal.id, deal]))
  const saved = Object.fromEntries(
    STAGES.map((s) => [s, full[s].filter((d) => isOnBoard(d, today)).map((d) => d.id)]),
  ) as Layout
  const layout = dragged ?? saved
  const summary = openTotals(deals.data)

  const stageOf = (id: UniqueIdentifier) =>
    STAGES.find((stage) => stage === id || layout[stage].includes(id as number))

  // Make room in the other column as the card passes over it.
  const dragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const from = stageOf(active.id)
    const to = stageOf(over.id)
    if (!from || !to || from === to) return
    const id = active.id as number
    const overIndex = layout[to].indexOf(over.id as number)
    const top = active.rect.current.translated?.top ?? 0
    const below = top > over.rect.top + over.rect.height / 2
    const index = overIndex < 0 ? layout[to].length : overIndex + (below ? 1 : 0)
    const next = [...layout[to]]
    next.splice(index, 0, id)
    setDragged({ ...layout, [from]: layout[from].filter((x) => x !== id), [to]: next })
  }

  const dragEnd = ({ active, over }: DragEndEvent) => {
    setDragged(null)
    const id = active.id as number
    const deal = byId.get(id)
    const stage = stageOf(active.id)
    if (!over || !deal || !stage) return

    let cards = layout[stage]
    const overIndex = cards.indexOf(over.id as number)
    if (overIndex >= 0) cards = arrayMove(cards, cards.indexOf(id), overIndex)
    const index = cards.indexOf(id)
    if (stage === deal.stage && index === saved[stage].indexOf(id)) return

    const position = dropPosition(
      full[stage].map((d) => d.id).filter((x) => x !== id),
      cards.filter((x) => x !== id),
      index,
    )
    const reopened =
      (deal.stage === 'won' || deal.stage === 'lost') && stage !== 'won' && stage !== 'lost'
    move({ id, stage, position }, (changed) => {
      // The old close date would make it late tomorrow, so ask for a new one.
      const fresh = changed.find((d) => d.id === id)
      if (reopened && fresh) setForm({ reopened: fresh })
    })
  }

  const describe = (id: UniqueIdentifier) => byId.get(id as number)?.name ?? ''
  const place = (id: UniqueIdentifier) => STAGE_NAMES[stageOf(id) ?? 'new']

  return (
    <>
      <PageHeader title="Pipeline">
        <div className="flex flex-wrap items-center gap-7">
          <dl className="flex flex-wrap gap-7">
            {(
              [
                ['Open value', summary.value],
                ['Expected revenue', summary.expected],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex items-baseline gap-2.5">
                <dt className="text-quiet">{label}</dt>
                <dd className="text-lg font-semibold">
                  <Money value={value} />
                </dd>
              </div>
            ))}
          </dl>
          <button type="button" className="btn-primary" onClick={() => setForm({ stage: 'new' })}>
            Add deal
          </button>
        </div>
      </PageHeader>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={() => setDragged(saved)}
        onDragOver={dragOver}
        onDragEnd={dragEnd}
        onDragCancel={() => setDragged(null)}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              'Press Enter to open the deal. Press Space to pick it up, use the arrow keys to move it, and press Space again to drop it.',
          },
          announcements: {
            onDragStart: ({ active }) => `Picked up ${describe(active.id)}.`,
            onDragOver: ({ active, over }) =>
              over ? `${describe(active.id)} is over ${place(over.id)}.` : undefined,
            onDragEnd: ({ active, over }) =>
              over ? `${describe(active.id)} was dropped in ${place(over.id)}.` : undefined,
            onDragCancel: ({ active }) => `${describe(active.id)} was not moved.`,
          },
        }}
      >
        <div className="grid grid-cols-[repeat(6,minmax(176px,1fr))] gap-2 overflow-x-auto p-0.5 pb-3">
          {STAGES.map((stage) => (
            <Column
              key={stage}
              stage={stage}
              // Totals follow the saved data, so they change on drop.
              totals={columnTotals(saved[stage].map((id) => byId.get(id)!))}
              cards={layout[stage].map((id) => byId.get(id)!).filter(Boolean)}
              onAdd={(s) => setForm({ stage: s })}
              onOpen={(deal) => navigate(`/deals/${deal.id}`)}
            />
          ))}
        </div>
      </DndContext>

      {form && 'stage' in form && <DealForm stage={form.stage} onClose={() => setForm(null)} />}
      {form && 'reopened' in form && (
        <DealForm deal={form.reopened} focusCloseDate onClose={() => setForm(null)} />
      )}
    </>
  )
}
