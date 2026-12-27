import { describe, expect, it } from 'vitest'
import type { Deal, Stage } from '../../api/types'
import { columns, columnTotals, dropPosition, isOnBoard, moveDeal, openTotals } from './board'

const today = '2026-12-15'

const deal = (id: number, stage: Stage, position: number, values: Partial<Deal> = {}) =>
  ({
    id,
    stage,
    position,
    value: 1000,
    probability: 10,
    close_date: '2027-01-01',
    ...values,
  }) as Deal

const order = (deals: Deal[], stage: Stage) => columns(deals)[stage].map((d) => d.id)

const deals = [
  deal(1, 'new', 0),
  deal(2, 'new', 1),
  deal(3, 'new', 2),
  deal(4, 'proposal', 0, { value: 4000, probability: 50 }),
]

describe('moving a card', () => {
  it('reorders within a column and keeps the rest of the deal', () => {
    const after = moveDeal(deals, 1, 'new', 2, today)
    expect(order(after, 'new')).toEqual([2, 3, 1])
    expect(after.map((d) => d.position).slice(0, 3)).toEqual([0, 1, 2])
    expect(after.find((d) => d.id === 1)?.probability).toBe(10)
  })

  it('changes stage, probability and totals', () => {
    const after = moveDeal(deals, 2, 'proposal', 1, today)
    expect(order(after, 'new')).toEqual([1, 3])
    expect(order(after, 'proposal')).toEqual([4, 2])
    expect(columnTotals(columns(after).proposal)).toEqual({ count: 2, value: 5000, expected: 2500 })
    expect(openTotals(after)).toEqual({ count: 4, value: 7000, expected: 2700 })
  })

  it('leaves Won out of the open totals and dates it today', () => {
    const after = moveDeal(deals, 4, 'won', 0, today)
    expect(after.find((d) => d.id === 4)).toMatchObject({ probability: 100, close_date: today })
    expect(openTotals(after)).toEqual({ count: 3, value: 3000, expected: 300 })
  })
})

describe('the 90 day limit', () => {
  it.each([
    ['won', '2026-09-16', true],
    ['won', '2026-09-15', false],
    ['lost', '2026-09-15', false],
    ['lost', '2027-06-01', true],
    ['new', '2020-01-01', true],
  ] as const)('%s closed %s shows: %s', (stage, close_date, shown) => {
    expect(isOnBoard(deal(1, stage, 0, { close_date }), today)).toBe(shown)
  })
})

describe('dropping into a column with hidden deals', () => {
  // Cards 10, 30 and 50 are visible. 20, 40 and 60 are hidden.
  const full = [10, 20, 30, 40, 50, 60]
  const visible = [10, 30, 50]

  it.each([
    [0, [99, 10, 20, 30, 40, 50, 60]],
    [1, [10, 20, 99, 30, 40, 50, 60]],
    [2, [10, 20, 30, 40, 99, 50, 60]],
    [3, [10, 20, 30, 40, 50, 99, 60]],
  ])('visible place %i', (index, expected) => {
    const result = [...full]
    result.splice(dropPosition(full, visible, index), 0, 99)
    expect(result).toEqual(expected)
  })

  it('goes to the top when nothing is visible', () => {
    expect(dropPosition([20, 40], [], 0)).toBe(0)
  })
})
