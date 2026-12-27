import type { FormEventHandler, ReactNode } from 'react'
import { Dialog } from './Dialog'

/** The outer part every form shares: title, fields, error, Cancel and Save. */
export function FormPanel({
  title,
  onClose,
  onSubmit,
  saving,
  error,
  children,
}: {
  title: string
  onClose: () => void
  onSubmit: FormEventHandler<HTMLFormElement>
  saving: boolean
  error?: string
  children: ReactNode
}) {
  return (
    <Dialog title={title} onClose={onClose} side>
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        {children}
        {error && (
          <p role="alert" className="font-semibold text-alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            Save
          </button>
        </div>
      </form>
    </Dialog>
  )
}
