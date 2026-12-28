import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Money } from '../../components/Money'

export type TopEntry = { id: number; to: string; name: string; detail: ReactNode; value: number }

/** A ranked panel: place, name, a line of detail and the value won. */
export function TopList({ title, items }: { title: string; items: TopEntry[] }) {
  return (
    <section className="panel" aria-label={title}>
      <h2>{title}</h2>
      {items.length === 0 && <p className="mt-2 text-quiet">Nothing won yet.</p>}
      <ol className="mt-2">
        {items.map((item, index) => (
          <li key={item.id} className="grid grid-cols-[24px_1fr_auto] items-center gap-3 py-2">
            <span className="num text-quiet" aria-hidden="true">
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="font-semibold break-words">
                <Link className="hover:underline" to={item.to}>
                  {item.name}
                </Link>
              </p>
              <p className="text-quiet">{item.detail}</p>
            </div>
            <span className="font-semibold">
              <Money value={item.value} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
