import type { ReactNode } from 'react'

/** A list that scrolls inside its panel. It takes focus so the arrow keys can scroll it. */
export function ScrollList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="mt-2 max-h-80 overflow-y-auto pr-2" aria-label={label} tabIndex={0}>
      {children}
    </ul>
  )
}
