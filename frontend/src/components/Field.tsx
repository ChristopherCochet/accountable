import { useId, type ReactNode } from 'react'

export interface FieldProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby'?: string
}

/** A label, a control and the message next to it. */
export function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: (props: FieldProps) => ReactNode
}) {
  const id = useId()
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? `${id}-error` : undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="text-[13px] font-semibold text-alert">
          {error}
        </p>
      )}
    </div>
  )
}
