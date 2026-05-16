import { faker } from '@faker-js/faker/locale/tr'
import { addDays, subDays, subMonths } from 'date-fns'
import type { MockDb } from './storage'
import { DEFAULT_CONFIG, type ConfigKey } from '@/domain/config'
import { CONTACT_RELATIONS, type ContactRelation } from '@/domain/contact'
import { CALL_STATUSES, type CallStatus } from '@/domain/call-log'
import type { User, Student, Contact, CallLog, BlacklistEntry, AuditLog, ConfigEntry } from '@/domain'
import { normalizePhone } from '@/lib/phone'
import { computeNextCallDate } from '@/lib/scheduling'

// Tekrarlanabilir seed — her seferinde aynı mock data
faker.seed(20260516)

const ADMIN_ID = 'user-admin'
const TEACHER_ID = 'user-teacher'
const SALES_IDS = ['user-sales-1', 'user-sales-2', 'user-sales-3']

const SOURCES = ['Reklam', 'Referans', 'Walk-in', 'Web sitesi', 'Sosyal medya'] as const
const TAG_POOL = ['öncelikli', 'yks', 'lgs', 'matematik', 'fen', 'edebiyat', 'mezun', 'sınav-yakın']
const GRADES = ['9', '10', '11', '12', 'Mezun']
const SCHOOLS = [
  'Atatürk Anadolu Lisesi',
  'Cumhuriyet Lisesi',
  'Fen Lisesi',
  'Anadolu Lisesi',
  'Özel Akademi Koleji',
  'İmam Hatip Lisesi',
]
const BLACKLIST_REASONS = [
  'Aranmak istemiyor',
  'Yanlış numara',
  'Telefon kapalı / kullanılmıyor',
  'Mahkeme talebi',
  'Şikayet',
]

function nowIso() {
  return new Date().toISOString()
}

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function pickN<T>(arr: readonly T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, n)
}

function tryFakerPhone(): string {
  // Türkiye mobil prefix'leriyle 10 haneli üret
  const prefixes = ['532', '533', '534', '535', '536', '537', '538', '539', '505', '506', '507', '530', '541', '542', '543', '544', '545']
  const prefix = pickOne(prefixes)
  const rest = faker.string.numeric(7)
  return normalizePhone(prefix + rest)
}

function buildUsers(): { users: User[]; passwords: Record<string, string> } {
  const createdAt = new Date('2026-01-01T08:00:00Z').toISOString()
  const users: User[] = [
    {
      id: ADMIN_ID,
      email: 'admin@akademi.dev',
      name: 'Sistem Yöneticisi',
      role: 'admin',
      isActive: true,
      createdAt,
    },
    {
      id: TEACHER_ID,
      email: 'teacher@akademi.dev',
      name: 'Ayşe Öğretmen',
      role: 'teacher',
      isActive: true,
      createdAt,
    },
    {
      id: SALES_IDS[0],
      email: 'sales@akademi.dev',
      name: 'Mehmet Danışman',
      role: 'sales',
      isActive: true,
      createdAt,
    },
    {
      id: SALES_IDS[1],
      email: 'fatma.danisman@akademi.dev',
      name: 'Fatma Danışman',
      role: 'sales',
      isActive: true,
      createdAt,
    },
    {
      id: SALES_IDS[2],
      email: 'ali.danisman@akademi.dev',
      name: 'Ali Danışman',
      role: 'sales',
      isActive: true,
      createdAt,
    },
  ]
  return {
    users,
    passwords: {
      [ADMIN_ID]: 'admin',
      [TEACHER_ID]: 'teacher',
      [SALES_IDS[0]]: 'sales',
      [SALES_IDS[1]]: 'sales',
      [SALES_IDS[2]]: 'sales',
    },
  }
}

export interface SeedOptions {
  studentCount?: number
  contactsPerStudentMin?: number
  contactsPerStudentMax?: number
  callLogsPerContactMin?: number
  callLogsPerContactMax?: number
  blacklistCount?: number
}

export function createSeed(options: SeedOptions = {}): MockDb {
  const {
    studentCount = 5000,
    contactsPerStudentMin = 1,
    contactsPerStudentMax = 3,
    callLogsPerContactMin = 0,
    callLogsPerContactMax = 4,
    blacklistCount = 60,
  } = options

  const { users, passwords } = buildUsers()
  const config: ConfigEntry[] = (Object.keys(DEFAULT_CONFIG) as ConfigKey[]).map((key) => ({
    key,
    value: DEFAULT_CONFIG[key],
    updatedAt: nowIso(),
    updatedBy: ADMIN_ID,
  }))

  const students: Student[] = []
  const contacts: Contact[] = []
  const callLogs: CallLog[] = []
  const blacklist: BlacklistEntry[] = []
  const auditLogs: AuditLog[] = []
  const seenNormalized = new Set<string>()

  // Blacklist önce — bazı numaraları rezerve et
  for (let i = 0; i < blacklistCount; i++) {
    let phone: string
    do {
      phone = tryFakerPhone()
    } while (seenNormalized.has(phone))
    seenNormalized.add(phone)
    const addedAt = subDays(new Date(), faker.number.int({ min: 1, max: 365 })).toISOString()
    blacklist.push({
      id: `blk-${i + 1}`,
      phoneNormalized: phone,
      studentName: faker.person.fullName(),
      reason: pickOne(BLACKLIST_REASONS),
      addedBy: ADMIN_ID,
      addedAt,
    })
  }

  for (let i = 0; i < studentCount; i++) {
    const studentId = `stu-${i + 1}`
    const createdAt = subDays(new Date(), faker.number.int({ min: 0, max: 540 })).toISOString()
    const updatedAt = createdAt

    // ~%85 öğrenci atanmış (sales). ~%50'sinde teacher da var.
    const assignedSalesId = Math.random() < 0.85 ? pickOne(SALES_IDS) : undefined
    const assignedTeacherId = Math.random() < 0.5 ? TEACHER_ID : undefined

    const student: Student = {
      id: studentId,
      fullName: faker.person.fullName(),
      grade: pickOne(GRADES),
      school: pickOne(SCHOOLS),
      notes: Math.random() < 0.3 ? faker.lorem.sentence() : undefined,
      assignedTeacherId,
      assignedSalesId,
      source: pickOne(SOURCES),
      tags: pickN(TAG_POOL, faker.number.int({ min: 0, max: 3 })),
      createdAt,
      updatedAt,
      createdBy: ADMIN_ID,
    }
    students.push(student)

    const contactCount = faker.number.int({
      min: contactsPerStudentMin,
      max: contactsPerStudentMax,
    })
    const relations = pickN(CONTACT_RELATIONS as readonly ContactRelation[], contactCount)

    for (let c = 0; c < contactCount; c++) {
      let phone: string
      do {
        phone = tryFakerPhone()
      } while (seenNormalized.has(phone))
      seenNormalized.add(phone)

      const contactId = `ctc-${contacts.length + 1}`
      const isPrimary = c === 0
      const relation = relations[c] ?? 'other'

      const contact: Contact = {
        id: contactId,
        studentId,
        relation,
        contactName:
          relation === 'self'
            ? student.fullName
            : faker.person.fullName(),
        phoneRaw: phone,
        phoneNormalized: phone,
        isPrimary,
        isActive: true,
        createdAt,
        updatedAt: createdAt,
      }

      // Bu kontak için call log'lar
      const logCount = faker.number.int({
        min: callLogsPerContactMin,
        max: callLogsPerContactMax,
      })

      let lastCalledAt: Date | null = null
      let lastStatus: CallStatus | null = null
      let lastNextCallDate: Date | null = null

      for (let l = 0; l < logCount; l++) {
        const status: CallStatus = pickOne(CALL_STATUSES)
        const baseDate: Date =
          lastCalledAt ?? subMonths(new Date(), faker.number.int({ min: 0, max: 6 }))
        const calledAt: Date = addDays(baseDate, faker.number.int({ min: 1, max: 30 }))
        // Geleceğe gitmesin
        const calledAtClamped: Date = calledAt > new Date() ? new Date() : calledAt

        const nextCallDate = computeNextCallDate(status, DEFAULT_CONFIG, calledAtClamped)
        const userId = assignedSalesId ?? ADMIN_ID

        callLogs.push({
          id: `cl-${callLogs.length + 1}`,
          contactId,
          userId,
          status,
          note: Math.random() < 0.6 ? faker.lorem.sentence() : '',
          calledAt: calledAtClamped.toISOString(),
          nextCallDate: nextCallDate.toISOString(),
        })

        lastCalledAt = calledAtClamped
        lastStatus = status
        lastNextCallDate = nextCallDate
      }

      if (lastCalledAt && lastStatus && lastNextCallDate) {
        contact.lastActionDate = lastCalledAt.toISOString()
        contact.currentStatus = lastStatus
        contact.nextCallDate = lastNextCallDate.toISOString()
      } else {
        // Hiç aranmamış olanların bir kısmına yakın bir nextCallDate ver
        if (Math.random() < 0.3) {
          contact.nextCallDate = addDays(new Date(), faker.number.int({ min: -5, max: 14 })).toISOString()
        }
      }

      contacts.push(contact)
    }

    // Bazı eski student'lar için audit log
    if (Math.random() < 0.1) {
      auditLogs.push({
        id: `audit-${auditLogs.length + 1}`,
        userId: ADMIN_ID,
        action: 'create',
        entityType: 'student',
        entityId: studentId,
        after: { fullName: student.fullName },
        at: createdAt,
      })
    }
  }

  const nextAuditId = () => `audit-${auditLogs.length + 1}`
  const pastIso = (daysAgo: number, hoursAgo = 0) =>
    new Date(Date.now() - daysAgo * 86_400_000 - hoursAgo * 3_600_000).toISOString()

  // Login/logout — her kullanıcı için son 60 günden çekilen birkaç oturum
  for (const u of users) {
    const sessionCount = faker.number.int({ min: 4, max: 9 })
    for (let i = 0; i < sessionCount; i++) {
      const days = faker.number.int({ min: 0, max: 60 })
      const hour = faker.number.int({ min: 0, max: 23 })
      const loginAt = pastIso(days, hour)
      auditLogs.push({
        id: nextAuditId(),
        userId: u.id,
        action: 'login',
        entityType: 'auth',
        entityId: u.id,
        at: loginAt,
      })
      if (Math.random() < 0.85) {
        const logoutAt = new Date(
          new Date(loginAt).getTime() + faker.number.int({ min: 5, max: 240 }) * 60_000,
        ).toISOString()
        auditLogs.push({
          id: nextAuditId(),
          userId: u.id,
          action: 'logout',
          entityType: 'auth',
          entityId: u.id,
          at: logoutAt,
        })
      }
    }
  }

  // Student update — rastgele 60 öğrenci güncellendi
  const sampleForUpdate = pickN(students, 60)
  for (const s of sampleForUpdate) {
    const changes: Array<{ field: string; before: unknown; after: unknown }> = []
    if (Math.random() < 0.5) {
      const newGrade = pickOne(GRADES.filter((g) => g !== s.grade))
      changes.push({ field: 'grade', before: s.grade, after: newGrade })
    }
    if (Math.random() < 0.4) {
      const newNotes = faker.lorem.sentence()
      changes.push({ field: 'notes', before: s.notes ?? null, after: newNotes })
    }
    if (changes.length === 0) continue
    const before: Record<string, unknown> = {}
    const after: Record<string, unknown> = {}
    for (const c of changes) {
      before[c.field] = c.before
      after[c.field] = c.after
    }
    auditLogs.push({
      id: nextAuditId(),
      userId: ADMIN_ID,
      action: 'update',
      entityType: 'student',
      entityId: s.id,
      before,
      after,
      at: pastIso(faker.number.int({ min: 1, max: 90 })),
    })
  }

  // Student assign — 40 öğrenci için atama loglarıyla
  const sampleForAssign = pickN(students, 40)
  for (const s of sampleForAssign) {
    auditLogs.push({
      id: nextAuditId(),
      userId: ADMIN_ID,
      action: 'assign',
      entityType: 'student',
      entityId: s.id,
      after: {
        assignedSalesId: s.assignedSalesId ?? null,
        assignedTeacherId: s.assignedTeacherId ?? null,
      },
      at: pastIso(faker.number.int({ min: 1, max: 180 })),
    })
  }

  // Contact create — 80 kontak için audit logu (yeni eklemeleri simüle eder)
  const sampleContacts = pickN(contacts, 80)
  for (const c of sampleContacts) {
    auditLogs.push({
      id: nextAuditId(),
      userId: pickOne([ADMIN_ID, ...SALES_IDS]),
      action: 'create',
      entityType: 'contact',
      entityId: c.id,
      after: {
        studentId: c.studentId,
        contactName: c.contactName,
        relation: c.relation,
        phoneNormalized: c.phoneNormalized,
      },
      at: c.createdAt,
    })
  }

  // Blacklist_add — her blacklist kaydı için (mock seed'de eksikti)
  for (const b of blacklist) {
    auditLogs.push({
      id: nextAuditId(),
      userId: b.addedBy,
      action: 'blacklist_add',
      entityType: 'blacklist',
      entityId: b.id,
      after: {
        phoneNormalized: b.phoneNormalized,
        studentName: b.studentName,
        reason: b.reason,
      },
      at: b.addedAt,
    })
  }

  // Blacklist_remove — geçmişte silinen bir kayıt için sahte log
  for (let i = 0; i < 3; i++) {
    auditLogs.push({
      id: nextAuditId(),
      userId: ADMIN_ID,
      action: 'blacklist_remove',
      entityType: 'blacklist',
      entityId: `blk-removed-${i + 1}`,
      before: {
        phoneNormalized: tryFakerPhone(),
        reason: pickOne(BLACKLIST_REASONS),
      },
      at: pastIso(faker.number.int({ min: 5, max: 120 })),
    })
  }

  // Config_change — birkaç tarihsel değişim
  auditLogs.push({
    id: nextAuditId(),
    userId: ADMIN_ID,
    action: 'config_change',
    entityType: 'config',
    entityId: 'period_unreachable_days',
    before: { value: 5 },
    after: { value: 3 },
    at: subMonths(new Date(), 2).toISOString(),
  })
  auditLogs.push({
    id: nextAuditId(),
    userId: ADMIN_ID,
    action: 'config_change',
    entityType: 'config',
    entityId: 'threshold_days',
    before: { value: 5 },
    after: { value: 3 },
    at: subMonths(new Date(), 1).toISOString(),
  })
  auditLogs.push({
    id: nextAuditId(),
    userId: ADMIN_ID,
    action: 'config_change',
    entityType: 'config',
    entityId: 'period_talked_months',
    before: { value: 4 },
    after: { value: 6 },
    at: pastIso(15),
  })

  // CSV_import — toplu içe aktarım örneği
  auditLogs.push({
    id: nextAuditId(),
    userId: ADMIN_ID,
    action: 'csv_import',
    entityType: 'student',
    entityId: 'batch',
    after: { inserted: 412, total: 450 },
    at: pastIso(7),
  })
  auditLogs.push({
    id: nextAuditId(),
    userId: ADMIN_ID,
    action: 'csv_import',
    entityType: 'student',
    entityId: 'batch',
    after: { inserted: 87, total: 100 },
    at: pastIso(22),
  })

  // Contact delete (soft) — birkaç eski kontak silindi
  for (let i = 0; i < 5; i++) {
    auditLogs.push({
      id: nextAuditId(),
      userId: ADMIN_ID,
      action: 'delete',
      entityType: 'contact',
      entityId: `ctc-deleted-${i + 1}`,
      before: {
        contactName: faker.person.fullName(),
        phoneNormalized: tryFakerPhone(),
      },
      at: pastIso(faker.number.int({ min: 1, max: 90 })),
    })
  }

  return {
    users,
    passwords,
    students,
    contacts,
    callLogs,
    blacklist,
    config,
    auditLogs,
  }
}
