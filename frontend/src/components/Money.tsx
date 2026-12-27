import { formatAmount } from '../format'

/** Money always shows its currency. */
export function Money({ value }: { value: number }) {
  return (
    <span className="num">
      {formatAmount(value)} <span className="text-[0.75em]">USD</span>
    </span>
  )
}
