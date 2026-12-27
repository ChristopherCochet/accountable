import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PageHeader } from './PageHeader'

/** The top of a detail page: name, fields, Edit and Delete. */
export function RecordHeader({
  title,
  back,
  fields,
  onEdit,
  onDelete,
}: {
  title: string
  back: { to: string; label: string }
  fields: [label: string, value: ReactNode][]
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <>
      <Link to={back.to} className="link text-quiet">
        ← {back.label}
      </Link>
      <PageHeader title={title}>
        <div className="flex gap-2">
          <button type="button" className="btn bg-white" onClick={onEdit}>
            Edit
          </button>
          <button type="button" className="btn-danger" onClick={onDelete}>
            Delete
          </button>
        </div>
      </PageHeader>
      <dl className="panel grid grid-cols-2 gap-x-8 gap-y-4 lg:grid-cols-4">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-quiet">{label}</dt>
            <dd className="font-medium break-words whitespace-pre-wrap">{value ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
