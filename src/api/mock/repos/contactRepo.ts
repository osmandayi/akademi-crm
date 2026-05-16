import type { Contact, CreateContactDto, UpdateContactDto, User } from '@/domain'
import { BlacklistedError, DuplicatePhoneError, ForbiddenError, NotFoundError } from '@/api/errors'
import { normalizePhone } from '@/lib/phone'
import { canAccessStudent } from '@/lib/rbac'
import type { MockDb } from '../storage'
import { generateId, nowIso } from './helpers'
import { lookupBlacklist, addBlacklist } from './blacklistRepo'

export function listContactsByStudent(db: MockDb, studentId: string): Contact[] {
  return db.contacts
    .filter((c) => c.studentId === studentId)
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))
}

export function getContact(db: MockDb, id: string): Contact {
  const contact = db.contacts.find((c) => c.id === id)
  if (!contact) throw new NotFoundError('Kontak', id)
  return contact
}

export function createContact(db: MockDb, dto: CreateContactDto, user: User): Contact {
  const student = db.students.find((s) => s.id === dto.studentId)
  if (!student) throw new NotFoundError('Öğrenci', dto.studentId)
  if (!canAccessStudent(user.role, student, user.id)) {
    throw new ForbiddenError('Bu öğrenciye kontak ekleyemezsiniz.')
  }

  const phoneNormalized = normalizePhone(dto.phoneRaw)

  const blacklisted = lookupBlacklist(db, phoneNormalized)
  if (blacklisted) {
    throw new BlacklistedError(phoneNormalized, blacklisted.reason, blacklisted.addedAt)
  }

  const duplicate = db.contacts.find(
    (c) => c.phoneNormalized === phoneNormalized && c.isActive,
  )
  if (duplicate) {
    throw new DuplicatePhoneError(phoneNormalized, duplicate.id)
  }

  // Eğer ilk kontak ise primary olsun
  const existingForStudent = listContactsByStudent(db, dto.studentId)
  const isPrimary = dto.isPrimary ?? existingForStudent.length === 0

  // Yeni primary olacaksa eskinin primary'sini kaldır
  if (isPrimary) {
    for (const c of existingForStudent) c.isPrimary = false
  }

  const now = nowIso()
  const contact: Contact = {
    id: generateId('ctc'),
    studentId: dto.studentId,
    relation: dto.relation,
    contactName: dto.contactName,
    phoneRaw: dto.phoneRaw,
    phoneNormalized,
    isPrimary,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }
  db.contacts.push(contact)
  return contact
}

export function updateContact(
  db: MockDb,
  id: string,
  dto: UpdateContactDto,
  user: User,
): Contact {
  const contact = getContact(db, id)
  const student = db.students.find((s) => s.id === contact.studentId)
  if (!student) throw new NotFoundError('Öğrenci', contact.studentId)
  if (!canAccessStudent(user.role, student, user.id)) {
    throw new ForbiddenError('Bu kontağı düzenleyemezsiniz.')
  }

  if (dto.phoneRaw !== undefined) {
    const newNormalized = normalizePhone(dto.phoneRaw)
    if (newNormalized !== contact.phoneNormalized) {
      const blacklisted = lookupBlacklist(db, newNormalized)
      if (blacklisted) {
        throw new BlacklistedError(newNormalized, blacklisted.reason, blacklisted.addedAt)
      }
      const duplicate = db.contacts.find(
        (c) => c.id !== id && c.phoneNormalized === newNormalized && c.isActive,
      )
      if (duplicate) {
        throw new DuplicatePhoneError(newNormalized, duplicate.id)
      }
      contact.phoneNormalized = newNormalized
      contact.phoneRaw = dto.phoneRaw
    }
  }
  if (dto.relation !== undefined) contact.relation = dto.relation
  if (dto.contactName !== undefined) contact.contactName = dto.contactName
  if (dto.isPrimary === true && !contact.isPrimary) {
    for (const c of db.contacts) {
      if (c.studentId === contact.studentId) c.isPrimary = c.id === contact.id
    }
  }
  contact.updatedAt = nowIso()
  return contact
}

export function moveContactToBlacklist(
  db: MockDb,
  id: string,
  reason: string,
  user: User,
): void {
  const contact = getContact(db, id)
  const student = db.students.find((s) => s.id === contact.studentId)
  if (!student) throw new NotFoundError('Öğrenci', contact.studentId)
  if (!canAccessStudent(user.role, student, user.id)) {
    throw new ForbiddenError('Bu kontağı kara listeye taşıyamazsınız.')
  }

  addBlacklist(
    db,
    {
      phoneNormalized: contact.phoneNormalized,
      studentName: student.fullName,
      reason,
      contactIdAtTimeOfAdd: contact.id,
    },
    user.id,
  )

  contact.isActive = false
  contact.updatedAt = nowIso()
}
