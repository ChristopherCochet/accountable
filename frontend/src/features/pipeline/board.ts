/** The board's ordering and totals, kept apart from the screen so it can be tested. */
import type { Deal, Stage } from '../../api/types'
import { arrayMove } from '@dnd-kit/sortable'
import { toIsoDate } from '../../format'
import { DEFAULT_PROBABILITY, expectedRevenue, isOpen, STAGES, totalValue } from '../../rules'

export const CLOSED_DAYS = 90

export type Columns = Record<Stage, Deal[]>

/** Won and Lost only show the last 90 days, so they don't grow forever. */
export function isOnBoard(deal: Deal, today: string) {
  if (isOpen(deal.stage)) return true
  const [year, month, day] = today.split('-').map(Number)
  return deal.close_date >= toIsoDate(new Date(year, month - 1, day - CLOSED_DAYS))
}

/** Every column in saved order, hidden deals included. */
export function columns(deals: Deal[]): Columns {
  const result = Object.fromEntries(STAGES.map((stage) => [stage, [] as Deal[]])) as Columns
  for (const deal of deals) result[deal.stage].push(deal)
  for (const list of Object.values(result)) {
    list.sort((a, b) => a.position - b.position || a.id - b.id)
  }
  return result
}

export const columnTotals = (deals: Deal[]) => ({
  count: deals.length,
  value: totalValue(deals),
  expected: expectedRevenue(deals),
})

/** The board summary leaves out Won and Lost. */
export const openTotals = (deals: Deal[]) => columnTotals(deals.filter((d) => isOpen(d.stage)))

/**
 * Turns a place among the cards you can see into a position in the full column:
 * directly before the visible card below it, or else directly after the last visible card.
 * Neither list includes the card being moved.
 */
export function dropPosition(full: number[], visible: number[], index: number) {
  if (index < visible.length) return full.indexOf(visible[index])
  return visible.length === 0 ? 0 : full.indexOf(visible[visible.length - 1]) + 1
}

/** What the server will do with a move, so the board can show it at once. */
export function moveDeal(
  deals: Deal[],
  id: number,
  stage: Stage,
  position: number,
  today: string,
): Deal[] {
  const moving = deals.find((deal) => deal.id === id)
  if (!moving) return deals
  const changed = moving.stage !== stage
  const moved: Deal = {
    ...moving,
    stage,
    probability: changed ? DEFAULT_PROBABILITY[stage] : moving.probability,
    close_date: changed && !isOpen(stage) ? today : moving.close_date,
  }
  const all = columns(deals.filter((deal) => deal.id !== id))
  all[stage].splice(position, 0, moved)
  return STAGES.flatMap((s) => all[s].map((deal, index) => ({ ...deal, position: index })))
}

/** The visible card ids of each column. */
export type Layout = Record<Stage, number[]>

/** A card or a column itself, as the thing being dragged over. */
export type Target = number | string

export const stageOf = (layout: Layout, target: Target) =>
  STAGES.find((stage) => stage === target || layout[stage].includes(target as number))

/** Makes room in another column as the card passes over it. Null if it stays in its column. */
export function dragAcross(layout: Layout, id: number, over: Target, below: boolean) {
  const from = stageOf(layout, id)
  const to = stageOf(layout, over)
  if (!from || !to || from === to) return null
  const overIndex = layout[to].indexOf(over as number)
  const index = overIndex < 0 ? layout[to].length : overIndex + (below ? 1 : 0)
  const next = [...layout[to]]
  next.splice(index, 0, id)
  return { ...layout, [from]: layout[from].filter((x) => x !== id), [to]: next }
}

/** The move to save when a card is dropped, or null if it is back where it was. */
export function planDrop(
  layout: Layout,
  saved: Layout,
  full: Columns,
  deal: Deal,
  over: Target,
): { stage: Stage; position: number; reopened: boolean } | null {
  const stage = stageOf(layout, deal.id)
  if (!stage) return null

  let cards = layout[stage]
  const overIndex = cards.indexOf(over as number)
  if (overIndex >= 0) cards = arrayMove(cards, cards.indexOf(deal.id), overIndex)
  const index = cards.indexOf(deal.id)
  if (stage === deal.stage && index === saved[stage].indexOf(deal.id)) return null

  const others = (ids: number[]) => ids.filter((x) => x !== deal.id)
  const position = dropPosition(others(full[stage].map((d) => d.id)), others(cards), index)
  return { stage, position, reopened: !isOpen(deal.stage) && isOpen(stage) }
}
