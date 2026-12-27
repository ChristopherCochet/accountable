import type { ReactNode } from 'react'

export function EmptyState({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 py-10 text-quiet">
      <p>{text}</p>
      {children}
    </div>
  )
}
