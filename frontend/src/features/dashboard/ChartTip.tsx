import type { ReactNode } from 'react'

/** The details box shown on hover, shared by the river and the charts. */
export function ChartTip({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  return (
    <div
      role="tooltip"
      className="rounded-xl bg-white px-3 py-2 text-sm whitespace-nowrap shadow-lg"
    >
      <p className="font-semibold">{title}</p>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-quiet">{label}</dt>
            <dd className="num font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
