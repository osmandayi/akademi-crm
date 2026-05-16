import type { CallLog, CreateCallLogDto, User } from '@/domain'
import { ForbiddenError, NotFoundError } from '@/api/errors'
import { canAccessStudent } from '@/lib/rbac'
import { computeNextCallDate } from '@/lib/scheduling'
import type { MockDb } from '../storage'
import { generateId, nowIso } from './helpers'
import { getConfigSnapshot } from './configRepo'

export function listCallLogsByContact(db: MockDb, contactId: string): CallLog[] {
  return db.callLogs
    .filter((c) => c.contactId === contactId)
    .sort((a, b) => b.calledAt.localeCompare(a.calledAt))
}

export function createCallLog(db: MockDb, dto: CreateCallLogDto, user: User): CallLog {
  const contact = db.contacts.find((c) => c.id === dto.contactId)
  if (!contact) throw new NotFoundError('Kontak', dto.contactId)
  const student = db.students.find((s) => s.id === contact.studentId)
  if (!student) throw new NotFoundError('Öğrenci', contact.studentId)
  if (!canAccessStudent(user.role, student, user.id)) {
    throw new ForbiddenError('Bu kontağa arama kaydı ekleyemezsiniz.')
  }

  const config = getConfigSnapshot(db)
  const calledAt = new Date()
  const nextCallDate = computeNextCallDate(dto.status, config, calledAt)

  const log: CallLog = {
    id: generateId('cl'),
    contactId: dto.contactId,
    userId: user.id,
    status: dto.status,
    note: dto.note,
    calledAt: calledAt.toISOString(),
    nextCallDate: nextCallDate.toISOString(),
  }
  db.callLogs.push(log)

  // Parent contact'i güncelle (snapshot)
  contact.lastActionDate = log.calledAt
  contact.currentStatus = dto.status
  contact.nextCallDate = log.nextCallDate
  contact.updatedAt = nowIso()

  return log
}
