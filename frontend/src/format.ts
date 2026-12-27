/** How money, dates and times are written. */

const number = new Intl.NumberFormat('en-US')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "$48,000" without the currency, for places that show USD separately. */
export const formatAmount = (value: number) => `$${number.format(value)}`

export const formatMoney = (value: number) => `${formatAmount(value)} USD`

/** "$48k", for chart axes. */
export function formatShortMoney(value: number) {
  if (value >= 1_000_000) return `$${number.format(Math.round(value / 100_000) / 10)}M`
  if (value >= 1000) return `$${number.format(Math.round(value / 100) / 10)}k`
  return `$${value}`
}

const pad = (n: number) => String(n).padStart(2, '0')

/** A Date as YYYY-MM-DD in local time. */
export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const toIsoDateTime = (date: Date) =>
  `${toIsoDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`

/** "Dec 15", with the year if it is not the current one. */
export function formatDate(isoDate: string, today: Date = new Date()) {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number)
  const text = `${MONTHS[month - 1]} ${day}`
  return year === today.getFullYear() ? text : `${text}, ${year}`
}

export const formatMonth = (isoMonth: string) => MONTHS[Number(isoMonth.slice(5, 7)) - 1]

/** "2 hours ago", "yesterday", "in 3 days" or a date. */
export function formatTimeAgo(isoDateTime: string, now: Date = new Date()) {
  const then = new Date(isoDateTime)
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000)
  if (minutes < 0) return formatDate(isoDateTime, now)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const days = Math.round((startOf(now).getTime() - startOf(then).getTime()) / 86_400_000)
  if (days === 0 || minutes < 12 * 60) {
    const hours = Math.floor(minutes / 60)
    return `${hours} hour${hours === 1 ? '' : 's'} ago`
  }
  if (days === 1) return 'yesterday'
  if (days < 14) return `${days} days ago`
  return formatDate(isoDateTime, now)
}
