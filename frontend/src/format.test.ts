import { describe, expect, it } from 'vitest'
import { formatDate, formatMoney, formatShortMoney, formatTimeAgo } from './format'

const now = new Date(2026, 11, 15, 14, 0)

describe('money', () => {
  it('always names the currency', () => {
    expect(formatMoney(48000)).toBe('$48,000 USD')
    expect(formatMoney(0)).toBe('$0 USD')
  })

  it('is short on chart axes', () => {
    expect(formatShortMoney(48000)).toBe('$48k')
    expect(formatShortMoney(0)).toBe('$0')
    expect(formatShortMoney(12500)).toBe('$12.5k')
    expect(formatShortMoney(1_200_000)).toBe('$1.2M')
  })
})

describe('dates', () => {
  it('adds the year only when it differs', () => {
    expect(formatDate('2026-12-05', now)).toBe('Dec 5')
    expect(formatDate('2027-01-20', now)).toBe('Jan 20, 2027')
  })

  it.each([
    ['2026-12-15T13:59:40', 'just now'],
    ['2026-12-15T13:20:00', '40 min ago'],
    ['2026-12-15T12:00:00', '2 hours ago'],
    ['2026-12-15T13:00:00', '1 hour ago'],
    ['2026-12-14T09:00:00', 'yesterday'],
    ['2026-12-12T09:00:00', '3 days ago'],
    ['2026-10-01T09:00:00', 'Oct 1'],
  ])('says how long ago %s was', (then, text) => {
    expect(formatTimeAgo(then, now)).toBe(text)
  })
})
