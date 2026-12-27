import { useList, useRecord, useSave } from '../../api/hooks'
import type { Contact, ContactDetail } from '../../api/types'

export const useContacts = (status = '') =>
  useList<Contact>('contacts', status ? `?status=${status}` : '')
export const useContact = (id: number) => useRecord<ContactDetail>('contacts', id)
export const useSaveContact = (id?: number) => useSave<Contact>('contacts', id)
