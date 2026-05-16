import type {
  AddBlacklistDto,
  AssignStudentDto,
  BadgeColorMap,
  CallStatus,
  ConfigKey,
  CreateCallLogDto,
  CreateContactDto,
  CreateStudentDto,
  CreateUserDto,
  CsvImportReport,
  CsvStudentRow,
  DashboardSummary,
  ListParams,
  TimelineEntry,
  UpdateContactDto,
  UpdateStudentDto,
  UpdateUserDto,
  User,
} from '@/domain'
import { DEFAULT_BADGE_COLORS } from '@/domain/appearance'
import type { ApiClient, LoginResult, StudentWithContacts } from '../client'
import { ForbiddenError, UnauthorizedError } from '../errors'
import { hasPermission } from '@/lib/rbac'
import { realisticLatency } from '@/lib/delay'
import { tryNormalizePhone } from '@/lib/phone'
import { differenceInDays, isAfter, isBefore, startOfDay, subDays } from 'date-fns'
import { createSeed } from './seed'
import { loadDb, saveDb, resetDb, type MockDb } from './storage'
import {
  createUser,
  findUserByEmail,
  findUserById,
  listUsers,
  updateUser,
  verifyPassword,
} from './repos/userRepo'
import {
  addBlacklist,
  listBlacklist,
  lookupBlacklist,
  removeBlacklist,
} from './repos/blacklistRepo'
import { getConfigSnapshot, listConfig, updateConfig } from './repos/configRepo'
import { listAudit, logAudit } from './repos/auditRepo'
import {
  assignStudent,
  createStudent,
  getStudent,
  listStudents,
  updateStudent,
} from './repos/studentRepo'
import {
  createContact,
  getContact,
  listContactsByStudent,
  moveContactToBlacklist,
  updateContact,
} from './repos/contactRepo'
import { createCallLog, listCallLogsByContact } from './repos/callLogRepo'

const TOKEN_PREFIX = 'mock-token-'

export interface MockClientDeps {
  /** Geçerli oturum sahibi kullanıcıyı döndürmeli. Yoksa null. */
  getCurrentUser: () => User | null
}

interface InternalState {
  db: MockDb
}

function persist(state: InternalState) {
  saveDb(state.db)
}

function requireUser(deps: MockClientDeps): User {
  const u = deps.getCurrentUser()
  if (!u) throw new UnauthorizedError()
  return u
}

function requirePermission(deps: MockClientDeps, permission: Parameters<typeof hasPermission>[1]) {
  const user = requireUser(deps)
  if (!hasPermission(user.role, permission)) throw new ForbiddenError()
  return user
}

export function createMockClient(deps: MockClientDeps): ApiClient {
  // DB'yi yükle, yoksa seed üret
  const state: InternalState = {
    db: loadDb() ?? createSeed(),
  }
  if (!loadDb()) persist(state)

  // Dev kolaylığı için global erişim (console smoke test)
  if (typeof window !== 'undefined') {
    ;(window as unknown as { __mockDb: () => MockDb }).__mockDb = () => state.db
    ;(window as unknown as { __resetMockDb: () => void }).__resetMockDb = () => {
      resetDb()
      state.db = createSeed()
      persist(state)
      console.info('[mock] Reset complete. Refresh the page.')
    }
  }

  return {
    auth: {
      async login(email, password) {
        await realisticLatency()
        const user = verifyPassword(state.db, email, password)
        if (!user) throw new UnauthorizedError('E-posta veya parola hatalı.')
        logAudit(state.db, {
          userId: user.id,
          action: 'login',
          entityType: 'auth',
          entityId: user.id,
        })
        persist(state)
        const result: LoginResult = { user, token: TOKEN_PREFIX + user.id }
        return result
      },
      async me() {
        await realisticLatency()
        const u = requireUser(deps)
        return u
      },
      async logout() {
        await realisticLatency()
        const u = deps.getCurrentUser()
        if (u) {
          logAudit(state.db, {
            userId: u.id,
            action: 'logout',
            entityType: 'auth',
            entityId: u.id,
          })
          persist(state)
        }
      },
    },

    users: {
      async list() {
        await realisticLatency()
        requirePermission(deps, 'users.manage')
        return listUsers(state.db)
      },
      async create(dto: CreateUserDto) {
        await realisticLatency()
        const actor = requirePermission(deps, 'users.manage')
        const user = createUser(state.db, dto)
        logAudit(state.db, {
          userId: actor.id,
          action: 'create',
          entityType: 'user',
          entityId: user.id,
          after: { email: user.email, role: user.role },
        })
        persist(state)
        return user
      },
      async update(id, dto: UpdateUserDto) {
        await realisticLatency()
        const actor = requirePermission(deps, 'users.manage')
        const before = findUserById(state.db, id)
        const user = updateUser(state.db, id, dto)
        logAudit(state.db, {
          userId: actor.id,
          action: 'update',
          entityType: 'user',
          entityId: user.id,
          before: before && { ...before },
          after: { ...user },
        })
        persist(state)
        return user
      },
    },

    students: {
      async list(params: ListParams) {
        await realisticLatency()
        const user = requireUser(deps)
        return listStudents(state.db, params, { user })
      },
      async get(id) {
        await realisticLatency()
        const user = requireUser(deps)
        const student = getStudent(state.db, id, { user })
        const contacts = listContactsByStudent(state.db, id)
        const result: StudentWithContacts = { ...student, contacts }
        return result
      },
      async create(dto: CreateStudentDto) {
        await realisticLatency()
        const actor = requirePermission(deps, 'students.create')
        const student = createStudent(state.db, dto, actor.id)
        logAudit(state.db, {
          userId: actor.id,
          action: 'create',
          entityType: 'student',
          entityId: student.id,
          after: { fullName: student.fullName },
        })
        persist(state)
        return student
      },
      async update(id, dto: UpdateStudentDto) {
        await realisticLatency()
        const user = requireUser(deps)
        const before = { ...getStudent(state.db, id, { user }) }
        const updated = updateStudent(state.db, id, dto, { user })
        logAudit(state.db, {
          userId: user.id,
          action: 'update',
          entityType: 'student',
          entityId: id,
          before,
          after: { ...updated },
        })
        persist(state)
        return updated
      },
      async assign(id, dto: AssignStudentDto) {
        await realisticLatency()
        const actor = requirePermission(deps, 'students.assign')
        const updated = assignStudent(state.db, id, dto)
        logAudit(state.db, {
          userId: actor.id,
          action: 'assign',
          entityType: 'student',
          entityId: id,
          after: dto,
        })
        persist(state)
        return updated
      },
      async timeline(id: string): Promise<TimelineEntry[]> {
        await realisticLatency()
        const user = requireUser(deps)
        // RBAC scope: erişimi olmayan kullanıcı NotFoundError alır
        getStudent(state.db, id, { user })

        const contacts = state.db.contacts.filter((c) => c.studentId === id)
        const contactsById = new Map(contacts.map((c) => [c.id, c]))
        const contactIds = new Set(contacts.map((c) => c.id))
        const entries: TimelineEntry[] = []

        for (const log of state.db.callLogs) {
          if (!contactIds.has(log.contactId)) continue
          const contact = contactsById.get(log.contactId)
          entries.push({
            kind: 'call',
            id: log.id,
            at: log.calledAt,
            userId: log.userId,
            contactId: log.contactId,
            contactName: contact?.contactName ?? 'Silinmiş kontak',
            status: log.status,
            note: log.note,
            nextCallDate: log.nextCallDate,
          })
        }

        for (const audit of state.db.auditLogs) {
          if (audit.entityType === 'student' && audit.entityId === id) {
            if (audit.action === 'update') {
              entries.push({
                kind: 'student_update',
                id: audit.id,
                at: audit.at,
                userId: audit.userId,
                before: audit.before as Record<string, unknown> | undefined,
                after: audit.after as Record<string, unknown> | undefined,
              })
            } else if (audit.action === 'assign') {
              const after = (audit.after ?? {}) as {
                assignedSalesId?: string | null
                assignedTeacherId?: string | null
              }
              entries.push({
                kind: 'assignment',
                id: audit.id,
                at: audit.at,
                userId: audit.userId,
                assignedSalesId: after.assignedSalesId,
                assignedTeacherId: after.assignedTeacherId,
              })
            }
          } else if (audit.entityType === 'contact' && contactIds.has(audit.entityId)) {
            const contact = contactsById.get(audit.entityId)
            if (audit.action === 'create') {
              const after = (audit.after ?? {}) as {
                relation?: import('@/domain').ContactRelation
                phoneNormalized?: string
              }
              entries.push({
                kind: 'contact_create',
                id: audit.id,
                at: audit.at,
                userId: audit.userId,
                contactId: audit.entityId,
                contactName: contact?.contactName ?? 'Kontak',
                relation: contact?.relation ?? after.relation,
                phoneNormalized: contact?.phoneNormalized ?? after.phoneNormalized,
              })
            } else if (audit.action === 'blacklist_add') {
              const after = (audit.after ?? {}) as { reason?: string }
              entries.push({
                kind: 'contact_blacklisted',
                id: audit.id,
                at: audit.at,
                userId: audit.userId,
                contactId: audit.entityId,
                contactName: contact?.contactName ?? 'Kontak',
                phoneNormalized: contact?.phoneNormalized,
                reason: after.reason,
              })
            }
          }
        }

        // En yeniden eskiye
        entries.sort((a, b) => b.at.localeCompare(a.at))
        return entries
      },
    },

    contacts: {
      async listByStudent(studentId) {
        await realisticLatency()
        requireUser(deps)
        return listContactsByStudent(state.db, studentId)
      },
      async create(dto: CreateContactDto) {
        await realisticLatency()
        const user = requirePermission(deps, 'contacts.create')
        const contact = createContact(state.db, dto, user)
        logAudit(state.db, {
          userId: user.id,
          action: 'create',
          entityType: 'contact',
          entityId: contact.id,
          after: {
            studentId: contact.studentId,
            phoneNormalized: contact.phoneNormalized,
            relation: contact.relation,
          },
        })
        persist(state)
        return contact
      },
      async update(id, dto: UpdateContactDto) {
        await realisticLatency()
        const user = requirePermission(deps, 'contacts.edit')
        const before = { ...getContact(state.db, id) }
        const updated = updateContact(state.db, id, dto, user)
        logAudit(state.db, {
          userId: user.id,
          action: 'update',
          entityType: 'contact',
          entityId: id,
          before,
          after: { ...updated },
        })
        persist(state)
        return updated
      },
      async moveToBlacklist(id, reason) {
        await realisticLatency()
        const user = requirePermission(deps, 'blacklist.add')
        moveContactToBlacklist(state.db, id, reason, user)
        logAudit(state.db, {
          userId: user.id,
          action: 'blacklist_add',
          entityType: 'contact',
          entityId: id,
          after: { reason },
        })
        persist(state)
      },
    },

    callLogs: {
      async listByContact(contactId) {
        await realisticLatency()
        requireUser(deps)
        return listCallLogsByContact(state.db, contactId)
      },
      async create(dto: CreateCallLogDto) {
        await realisticLatency()
        const user = requirePermission(deps, 'call_logs.create')
        const log = createCallLog(state.db, dto, user)
        logAudit(state.db, {
          userId: user.id,
          action: 'create',
          entityType: 'call_log',
          entityId: log.id,
          after: { status: log.status, contactId: log.contactId, nextCallDate: log.nextCallDate },
        })
        persist(state)
        return log
      },
    },

    blacklist: {
      async list(params) {
        await realisticLatency()
        requirePermission(deps, 'blacklist.view')
        return listBlacklist(state.db, params)
      },
      async lookup(phoneNormalized) {
        await realisticLatency()
        requireUser(deps)
        return lookupBlacklist(state.db, phoneNormalized)
      },
      async add(dto: AddBlacklistDto) {
        await realisticLatency()
        const user = requirePermission(deps, 'blacklist.add')
        const entry = addBlacklist(state.db, dto, user.id)
        logAudit(state.db, {
          userId: user.id,
          action: 'blacklist_add',
          entityType: 'blacklist',
          entityId: entry.id,
          after: { phoneNormalized: entry.phoneNormalized, reason: entry.reason },
        })
        persist(state)
        return entry
      },
      async remove(id) {
        await realisticLatency()
        const user = requirePermission(deps, 'blacklist.remove')
        removeBlacklist(state.db, id)
        logAudit(state.db, {
          userId: user.id,
          action: 'blacklist_remove',
          entityType: 'blacklist',
          entityId: id,
        })
        persist(state)
      },
    },

    config: {
      async getAll() {
        await realisticLatency()
        requirePermission(deps, 'config.read')
        return listConfig(state.db)
      },
      async update(key: ConfigKey, value: number) {
        await realisticLatency()
        const actor = requirePermission(deps, 'config.write')
        const before = listConfig(state.db).find((c) => c.key === key)
        const entry = updateConfig(state.db, key, value, actor.id)
        logAudit(state.db, {
          userId: actor.id,
          action: 'config_change',
          entityType: 'config',
          entityId: key,
          before: before && { value: before.value },
          after: { value: entry.value },
        })
        persist(state)
        return entry
      },
    },

    audit: {
      async list(params) {
        await realisticLatency()
        requirePermission(deps, 'audit.view')
        return listAudit(state.db, params)
      },
    },

    appearance: {
      async get(): Promise<BadgeColorMap> {
        await realisticLatency()
        requireUser(deps)
        return mergeWithDefaults(state.db.appearance)
      },
      async update(patch): Promise<BadgeColorMap> {
        await realisticLatency()
        const actor = requirePermission(deps, 'config.write')
        const before = mergeWithDefaults(state.db.appearance)
        const next: BadgeColorMap = {
          roles: { ...before.roles, ...(patch.roles ?? {}) },
          actions: { ...before.actions, ...(patch.actions ?? {}) },
        }
        state.db.appearance = next
        logAudit(state.db, {
          userId: actor.id,
          action: 'config_change',
          entityType: 'config',
          entityId: 'appearance',
          before,
          after: next,
        })
        persist(state)
        return next
      },
    },

    csv: {
      async importStudents(rows: CsvStudentRow[]) {
        await realisticLatency()
        const user = requirePermission(deps, 'csv.import')
        const report: CsvImportReport = {
          total: rows.length,
          inserted: 0,
          duplicates: 0,
          blacklisted: 0,
          invalid: 0,
          duplicateRows: [],
          blacklistedRows: [],
          invalidRows: [],
        }
        const seenInBatch = new Set<string>()
        for (const row of rows) {
          const normalized = tryNormalizePhone(row.phone)
          if (!normalized) {
            report.invalid++
            report.invalidRows.push({ rowIndex: row.rowIndex, error: 'Geçersiz telefon' })
            continue
          }
          if (seenInBatch.has(normalized)) {
            report.duplicates++
            report.duplicateRows.push({ rowIndex: row.rowIndex, phone: normalized })
            continue
          }
          seenInBatch.add(normalized)
          const blacklisted = lookupBlacklist(state.db, normalized)
          if (blacklisted) {
            report.blacklisted++
            report.blacklistedRows.push({
              rowIndex: row.rowIndex,
              phone: normalized,
              reason: blacklisted.reason,
            })
            continue
          }
          const existing = state.db.contacts.find(
            (c) => c.phoneNormalized === normalized && c.isActive,
          )
          if (existing) {
            report.duplicates++
            report.duplicateRows.push({ rowIndex: row.rowIndex, phone: normalized })
            continue
          }
          const student = createStudent(
            state.db,
            {
              fullName: row.fullName,
              grade: row.grade,
              school: row.school,
              source: row.source,
              tags: row.tags ? row.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
            },
            user.id,
          )
          try {
            createContact(
              state.db,
              {
                studentId: student.id,
                contactName: row.contactName,
                phoneRaw: row.phone,
                relation: row.relation,
                isPrimary: true,
              },
              user,
            )
          } catch {
            // Beklenmeyen — student'i rollback et
            const idx = state.db.students.findIndex((s) => s.id === student.id)
            if (idx >= 0) state.db.students.splice(idx, 1)
            report.invalid++
            report.invalidRows.push({ rowIndex: row.rowIndex, error: 'Kontak oluşturulamadı' })
            continue
          }
          report.inserted++
        }
        logAudit(state.db, {
          userId: user.id,
          action: 'csv_import',
          entityType: 'student',
          entityId: 'batch',
          after: { inserted: report.inserted, total: report.total },
        })
        persist(state)
        return report
      },
      async exportStudents() {
        await realisticLatency()
        const user = requireUser(deps)
        const scoped = listStudents(state.db, { page: 1, pageSize: 1_000_000 }, { user })
        const header = ['id', 'fullName', 'grade', 'school', 'source', 'tags', 'createdAt']
        // RFC 4180 escape — Türkçe karakterler stringi olduğu gibi taşır
        const escape = (v: unknown): string => {
          const s = v == null ? '' : String(v)
          return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
        }
        const lines = [header.join(',')]
        for (const s of scoped.data) {
          lines.push(
            [
              s.id,
              escape(s.fullName),
              s.grade ?? '',
              escape(s.school ?? ''),
              s.source ?? '',
              escape(s.tags.join('|')),
              s.createdAt,
            ].join(','),
          )
        }
        // UTF-8 BOM (﻿) — Excel'in dosyayı UTF-8 olarak tanıması için.
        // CRLF satır sonu Excel/Windows standardı.
        return new Blob(['﻿', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
      },
    },

    dashboard: {
      async summary() {
        await realisticLatency()
        const user = requireUser(deps)
        const config = getConfigSnapshot(state.db)
        const todayStart = startOfDay(new Date())
        const last7 = subDays(todayStart, 6)
        const isAdmin = user.role === 'admin'

        // Scope filter for contacts via parent student
        const studentById = new Map(state.db.students.map((s) => [s.id, s]))
        const isInScope = (studentId: string) => {
          const s = studentById.get(studentId)
          if (!s) return false
          if (isAdmin) return true
          if (user.role === 'sales') return s.assignedSalesId === user.id
          if (user.role === 'teacher') return s.assignedTeacherId === user.id
          return false
        }

        const activeContacts = state.db.contacts.filter((c) => c.isActive && isInScope(c.studentId))

        let todayDueCount = 0
        let overdueCount = 0
        let upcomingCount = 0
        for (const c of activeContacts) {
          if (!c.nextCallDate) continue
          const dt = new Date(c.nextCallDate)
          const diff = differenceInDays(dt, todayStart)
          if (diff < 0) overdueCount++
          else if (diff === 0) todayDueCount++
          else if (diff <= config.threshold_days) upcomingCount++
        }

        const newStudentsThisWeek = state.db.students.filter(
          (s) => isInScope(s.id) && isAfter(new Date(s.createdAt), last7),
        ).length

        const callsTodayByUser = state.db.callLogs.filter((cl) => {
          if (cl.userId !== user.id) return false
          const dt = new Date(cl.calledAt)
          return !isBefore(dt, todayStart)
        }).length

        const statusBuckets = new Map<CallStatus, number>()
        const dayBuckets = new Map<string, number>()
        const userBuckets = new Map<string, number>()

        for (const cl of state.db.callLogs) {
          const cAfter = isAfter(new Date(cl.calledAt), last7)
          if (!cAfter) continue
          const contact = state.db.contacts.find((c) => c.id === cl.contactId)
          if (!contact || !isInScope(contact.studentId)) continue
          statusBuckets.set(cl.status, (statusBuckets.get(cl.status) ?? 0) + 1)
          const dayKey = cl.calledAt.slice(0, 10)
          dayBuckets.set(dayKey, (dayBuckets.get(dayKey) ?? 0) + 1)
          userBuckets.set(cl.userId, (userBuckets.get(cl.userId) ?? 0) + 1)
        }

        const last7Days = Array.from({ length: 7 }).map((_, i) => {
          const day = subDays(todayStart, 6 - i)
          const key = day.toISOString().slice(0, 10)
          return { date: key, count: dayBuckets.get(key) ?? 0 }
        })

        const statusDistribution = (
          ['unreachable', 'talked', 'call_later', 'wrong_number', 'busy'] as CallStatus[]
        ).map((status) => ({ status, count: statusBuckets.get(status) ?? 0 }))

        const userById = new Map(state.db.users.map((u) => [u.id, u]))
        const agentLeaderboard = [...userBuckets.entries()]
          .map(([userId, callCount]) => ({
            userId,
            name: userById.get(userId)?.name ?? userId,
            callCount,
          }))
          .sort((a, b) => b.callCount - a.callCount)
          .slice(0, 5)

        const summary: DashboardSummary = {
          todayDueCount,
          overdueCount,
          upcomingCount,
          totalActiveContacts: activeContacts.length,
          newStudentsThisWeek,
          callsTodayByUser,
          statusDistribution,
          last7Days,
          agentLeaderboard,
        }
        return summary
      },
    },
  }
}

export function getMockUserByEmail(deps: { db?: MockDb }, email: string) {
  if (!deps.db) return undefined
  return findUserByEmail(deps.db, email)
}

function mergeWithDefaults(stored: BadgeColorMap | undefined): BadgeColorMap {
  return {
    roles: { ...DEFAULT_BADGE_COLORS.roles, ...(stored?.roles ?? {}) },
    actions: { ...DEFAULT_BADGE_COLORS.actions, ...(stored?.actions ?? {}) },
  }
}
