import { describe, expect, it } from 'vitest'
import cases from '../../shared/rule-cases.json'
import type { Stage } from './api/types'
import { DEFAULT_PROBABILITY, expectedRevenue, isLate, isOpen } from './rules'

describe('rules match the backend', () => {
  it('has the same usual probability for each stage', () => {
    expect(DEFAULT_PROBABILITY).toEqual(cases.defaultProbability)
  })

  it.each(cases.deals)('$name', (deal) => {
    const stage = deal.stage as Stage
    expect(isOpen(stage)).toBe(deal.open)
    expect(isLate(stage, deal.close_date, cases.today)).toBe(deal.late)
    expect(expectedRevenue([deal])).toBe(deal.expected)
  })

  it('rounds a total once', () => {
    expect(expectedRevenue(cases.deals)).toBe(cases.total.expected)
  })
})
