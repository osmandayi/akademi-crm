import type { Id, IsoDate } from './common'

export type CallStatus = 'unreachable' | 'talked' | 'call_later' | 'wrong_number' | 'busy'

export const CALL_STATUSES: CallStatus[] = [
  'unreachable',
  'talked',
  'call_later',
  'wrong_number',
  'busy',
]

export const CALL_STATUS_LABELS: Record<CallStatus, string> = {
  unreachable: 'Ulaşılamadı',
  talked: 'Görüşüldü',
  call_later: 'Sonra Aranacak',
  wrong_number: 'Yanlış Numara',
  busy: 'Meşgul',
}

export interface CallLog {
  id: Id
  contactId: Id
  userId: Id
  status: CallStatus
  note: string
  calledAt: IsoDate
  nextCallDate: IsoDate
}

export interface CreateCallLogDto {
  contactId: Id
  status: CallStatus
  note: string
}
