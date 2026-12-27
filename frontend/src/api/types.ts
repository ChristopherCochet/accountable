/** Short names for the generated types. */
import type { components } from './schema'

type Schemas = components['schemas']

export type Organization = Schemas['Organization']
export type OrganizationDetail = Schemas['OrganizationDetail']
export type Contact = Schemas['Contact']
export type ContactStatus = Contact['status']
export type ContactDetail = Schemas['ContactDetail']
export type Deal = Schemas['Deal']
export type Stage = Deal['stage']
export type Activity = Schemas['Activity']
export type Dashboard = Schemas['Dashboard']
export type Month = Schemas['Month']
export type FunnelStage = Schemas['FunnelStage']
export type OrganizationCreate = Schemas['OrganizationCreate']
export type DeleteImpact = Schemas['DeleteImpact']
