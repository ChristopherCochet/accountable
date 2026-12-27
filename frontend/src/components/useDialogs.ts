import { useState } from 'react'

/** Which record is being added, edited or deleted. */
export function useDialogs<T>() {
  const [editing, setEditing] = useState<T | 'new' | null>(null)
  const [deleting, setDeleting] = useState<T | null>(null)
  return {
    editing,
    deleting,
    add: () => setEditing('new'),
    edit: setEditing,
    remove: setDeleting,
    close: () => {
      setEditing(null)
      setDeleting(null)
    },
  }
}
