import { useList, useRecord, useSave } from '../../api/hooks'
import type { Deal } from '../../api/types'

export const useDeals = () => useList<Deal>('deals')
export const useDeal = (id: number) => useRecord<Deal>('deals', id)
export const useSaveDeal = (id?: number) => useSave<Deal>('deals', id)
