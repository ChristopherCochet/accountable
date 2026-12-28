import type { Activity } from '../../api/types'

export const KIND_NAMES: Record<Activity['kind'], string> = {
  note: 'Note',
  call: 'Call',
  email: 'Email',
  stage_change: 'Stage change',
  status_change: 'Status change',
}

export type UserKind = 'note' | 'call' | 'email'

export const isSystem = (kind: Activity['kind']) =>
  kind === 'stage_change' || kind === 'status_change'
