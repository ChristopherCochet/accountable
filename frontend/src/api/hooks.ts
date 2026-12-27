/** The queries and changes every area has in common. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import { queryKeys, type Area } from './queryKeys'
import type { DeleteImpact } from './types'

export function useList<T>(area: Area, filter = '') {
  return useQuery({
    queryKey: queryKeys.list(area, filter),
    queryFn: () => api.get<T[]>(`/${area}${filter}`),
  })
}

export function useRecord<T>(area: Area, id: number) {
  return useQuery({
    queryKey: queryKeys.detail(area, id),
    queryFn: () => api.get<T>(`/${area}/${id}`),
  })
}

/** Reload everything shown, so no screen keeps an old figure. */
export function useReload() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: queryKeys.all })
}

export function useSave<T>(area: Area, id?: number) {
  const reload = useReload()
  return useMutation({
    mutationFn: (values: unknown) =>
      id === undefined ? api.post<T>(`/${area}`, values) : api.patch<T>(`/${area}/${id}`, values),
    onSuccess: reload,
  })
}

export function useDeleteImpact(area: Area, id: number) {
  return useQuery({
    queryKey: queryKeys.deleteImpact(area, id),
    queryFn: () => api.get<DeleteImpact>(`/${area}/${id}/delete-impact`),
  })
}

export function useDelete(area: Area) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/${area}/${id}`),
    onSuccess: (_result, id) =>
      // The deleted record is not asked for again.
      client.invalidateQueries({
        queryKey: queryKeys.all,
        predicate: ({ queryKey }) =>
          !(queryKey[1] === area && queryKey[2] === 'detail' && queryKey[3] === id),
      }),
  })
}
