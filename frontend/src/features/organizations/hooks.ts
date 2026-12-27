import { useList, useRecord, useSave } from '../../api/hooks'
import type { Organization, OrganizationDetail } from '../../api/types'

export const useOrganizations = () => useList<Organization>('organizations')
export const useOrganization = (id: number) => useRecord<OrganizationDetail>('organizations', id)
export const useSaveOrganization = (id?: number) => useSave<Organization>('organizations', id)
