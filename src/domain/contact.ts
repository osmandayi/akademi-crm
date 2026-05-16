import type { Id, IsoDate } from './common'
import type { CallStatus } from './call-log'

export type ContactRelation = 'mother' | 'father' | 'sibling' | 'self' | 'guardian' | 'other'

export const CONTACT_RELATIONS: ContactRelation[] = [
  'mother',
  'father',
  'sibling',
  'self',
  'guardian',
  'other',
]

export const CONTACT_RELATION_LABELS: Record<ContactRelation, string> = {
  mother: 'Anne',
  father: 'Baba',
  sibling: 'Kardeş',
  self: 'Kendisi',
  guardian: 'Vasi',
  other: 'Diğer',
}

export interface Contact {
  id: Id
  studentId: Id
  relation: ContactRelation
  contactName: string
  phoneRaw: string
  phoneNormalized: string
  isPrimary: boolean
  lastActionDate?: IsoDate
  nextCallDate?: IsoDate
  currentStatus?: CallStatus
  isActive: boolean
  createdAt: IsoDate
  updatedAt: IsoDate
}

export interface CreateContactDto {
  studentId: Id
  relation: ContactRelation
  contactName: string
  phoneRaw: string
  isPrimary?: boolean
}

export interface UpdateContactDto {
  relation?: ContactRelation
  contactName?: string
  phoneRaw?: string
  isPrimary?: boolean
}
