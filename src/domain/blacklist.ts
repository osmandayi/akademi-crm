import type { Id, IsoDate } from './common'

export interface BlacklistEntry {
  id: Id
  phoneNormalized: string
  studentName?: string
  reason: string
  addedBy: Id
  addedAt: IsoDate
  contactIdAtTimeOfAdd?: Id
}

export interface AddBlacklistDto {
  phoneNormalized: string
  studentName?: string
  reason: string
  contactIdAtTimeOfAdd?: Id
}
