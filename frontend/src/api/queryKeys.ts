/** Every piece of cached data is named here. */

export type Area = 'organizations' | 'contacts' | 'deals' | 'activities' | 'dashboard'

export const queryKeys = {
  all: ['data'] as const,
  list: (area: Area, filter = '') => ['data', area, 'list', filter] as const,
  detail: (area: Area, id: number) => ['data', area, 'detail', id] as const,
  timeline: (area: Area, id: number) => ['data', area, 'detail', id, 'timeline'] as const,
  deleteImpact: (area: Area, id: number) => ['data', area, 'detail', id, 'impact'] as const,
  dashboard: ['data', 'dashboard'] as const,
}
