import { useDelete, useDeleteImpact } from '../api/hooks'
import type { Area } from '../api/queryKeys'
import { ConfirmDelete } from './ConfirmDelete'
import { useToast } from './Toast'

/** Asks before deleting a record, and says what goes with it. */
export function DeleteDialog({
  area,
  record,
  note,
  onClose,
  onDeleted,
}: {
  area: Area
  record: { id: number; name: string }
  note?: string
  onClose: () => void
  onDeleted?: () => void
}) {
  const impact = useDeleteImpact(area, record.id)
  const remove = useDelete(area)
  const toast = useToast()

  const confirm = () =>
    remove.mutate(record.id, {
      onSuccess: () => {
        onClose()
        onDeleted?.()
      },
      onError: (error) => toast(error.message),
    })

  return (
    <ConfirmDelete
      name={record.name}
      impact={impact.data}
      note={note}
      error={remove.error?.message ?? impact.error?.message}
      busy={remove.isPending}
      onConfirm={confirm}
      onCancel={onClose}
    />
  )
}
