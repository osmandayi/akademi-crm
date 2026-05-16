import type { Id, IsoDate } from './common'
import type { CallStatus } from './call-log'
import type { ContactRelation } from './contact'

/**
 * Bir öğrencinin aktivite zaman çizelgesindeki tek bir kayıt.
 * Discriminated union — her kind farklı payload taşır, UI switch ile renderlar.
 *
 * Backend NestJS'e geçtiğimizde aynı tip kullanılır (domain paylaşılır).
 */
export type TimelineEntry =
  | TimelineCallEntry
  | TimelineStudentUpdateEntry
  | TimelineAssignmentEntry
  | TimelineContactCreateEntry
  | TimelineContactBlacklistedEntry

interface TimelineBase {
  id: Id
  at: IsoDate
  userId: Id
}

export interface TimelineCallEntry extends TimelineBase {
  kind: 'call'
  contactId: Id
  contactName: string
  status: CallStatus
  note: string
  nextCallDate: IsoDate
}

export interface TimelineStudentUpdateEntry extends TimelineBase {
  kind: 'student_update'
  /** Audit log before/after — UI'da değişen alanlar tespit edilir. */
  before?: Record<string, unknown>
  after?: Record<string, unknown>
}

export interface TimelineAssignmentEntry extends TimelineBase {
  kind: 'assignment'
  assignedSalesId?: Id | null
  assignedTeacherId?: Id | null
}

export interface TimelineContactCreateEntry extends TimelineBase {
  kind: 'contact_create'
  contactId: Id
  contactName: string
  relation?: ContactRelation
  phoneNormalized?: string
}

export interface TimelineContactBlacklistedEntry extends TimelineBase {
  kind: 'contact_blacklisted'
  contactId: Id
  contactName: string
  phoneNormalized?: string
  reason?: string
}
