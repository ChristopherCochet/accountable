import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { useReload, useSave } from '../../api/hooks'
import { queryKeys, type Area } from '../../api/queryKeys'
import type { Activity } from '../../api/types'
import { useToast } from '../../components/Toast'

export const useTimeline = (area: Area, id: number) =>
  useQuery({
    queryKey: queryKeys.timeline(area, id),
    queryFn: () => api.get<Activity[]>(`/${area}/${id}/timeline`),
  })

export const useSaveActivity = (id?: number) => useSave<Activity>('activities', id)

export function useFollowUpDone() {
  const reload = useReload()
  const toast = useToast()
  return useMutation({
    mutationFn: ({ id, done }: { id: number; done: boolean }) =>
      api.patch<Activity>(`/activities/${id}`, { follow_up_done: done }),
    onSuccess: reload,
    onError: (error) => toast(error.message),
  })
}

export function useDeleteActivity() {
  const reload = useReload()
  const toast = useToast()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/activities/${id}`),
    onSuccess: reload,
    onError: (error) => toast(error.message),
  })
}
