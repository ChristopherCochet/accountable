import type { ReactNode } from 'react'

/** A short list of linked records, each linking onward. */
export function Related({
  title,
  empty,
  items,
}: {
  title: string
  empty: string
  items: { key: number; main: ReactNode; details: ReactNode[] }[]
}) {
  return (
    <section className="panel" aria-label={title}>
      <h2 className="mb-2">{title}</h2>
      {items.length === 0 && <p className="text-quiet">{empty}</p>}
      <ul>
        {items.map((item) => (
          <li key={item.key} className="flex flex-wrap items-center gap-x-6 py-1.5">
            <span className="min-w-52">{item.main}</span>
            {item.details.filter(Boolean).map((detail, index) => (
              <span key={index} className="text-quiet">
                {detail}
              </span>
            ))}
          </li>
        ))}
      </ul>
    </section>
  )
}
