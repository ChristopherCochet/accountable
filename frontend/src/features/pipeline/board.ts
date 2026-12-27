/** The board's ordering and totals, kept apart from the screen so it can be tested. */
import type { Deal, Stage } from '../../api/types'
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
