/** The business rules. `backend/app/rules.py` is the same list in Python. */
import type { Stage } from './api/types'

export const STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']

export const STAGE_NAMES: Record<Stage, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
}

export const DEFAULT_PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
}

export const isOpen = (stage: Stage) => stage !== 'won' && stage !== 'lost'

/** Dates are YYYY-MM-DD text, which sorts in date order. */
export const isLate = (stage: Stage, closeDate: string, today: string) =>
  isOpen(stage) && closeDate < today

export const totalValue = (deals: { value: number }[]) =>
  deals.reduce((total, deal) => total + deal.value, 0)

/** Whole dollars. Rounds once, halves up. */
export const expectedRevenue = (deals: { value: number; probability: number }[]) =>
  Math.floor((deals.reduce((total, d) => total + d.value * d.probability, 0) + 50) / 100)
