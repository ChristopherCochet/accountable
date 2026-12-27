import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { useReload } from '../../api/hooks'
import { queryKeys } from '../../api/queryKeys'
import type { Deal, Stage } from '../../api/types'
import { useToast } from '../../components/Toast'
import { toIsoDate } from '../../format'
import { moveDeal } from './board'

interface Move {
  id: number
  stage: Stage
  position: number
}

const MOVE_KEY = ['move-deal']

/**
 * Optimistic update: the board changes on drop, then the server confirms.
 * If saving fails the card goes back.
 */
export function useMoveDeal() {
  const client = useQueryClient()
  const reload = useReload()
  const toast = useToast()
  const key = queryKeys.list('deals')

  const mutation = useMutation({
    mutationKey: MOVE_KEY,
    // Moves are sent one at a time, so they are saved in the order they were made.
    scope: { id: 'move-deal' },
    mutationFn: ({ id, stage, position }: Move & { before: Deal[] }) =>
      api.post<Deal[]>(`/deals/${id}/move`, { stage, position }),
    onError: (error, { before }) => {
      client.setQueryData(key, before)
      toast(`The move was not saved. ${error.message}`)
    },
    onSettled: () => {
      if (client.isMutating({ mutationKey: MOVE_KEY }) === 1) return reload()
    },
  })

  return (move: Move, onSaved?: (deals: Deal[]) => void) => {
    void client.cancelQueries({ queryKey: key })
    const before = client.getQueryData<Deal[]>(key) ?? []
    const today = toIsoDate(new Date())
    client.setQueryData(key, moveDeal(before, move.id, move.stage, move.position, today))
    mutation.mutateAsync({ ...move, before }).then(onSaved, () => {})
  }
}
