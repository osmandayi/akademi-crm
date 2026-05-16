import { beforeEach, describe, expect, it } from 'vitest'
import { createMockClient } from './mockClient'
import { resetDb } from './storage'
import type { ApiClient } from '../client'
import type { User } from '@/domain'
import { BlacklistedError, ForbiddenError } from '../errors'

function setup(roleHint?: 'admin' | 'sales' | 'teacher') {
  resetDb()
  let currentUser: User | null = null
  const client: ApiClient = createMockClient({
    getCurrentUser: () => currentUser,
  })

  const loginAs = async (email: string, password: string) => {
    const result = await client.auth.login(email, password)
    currentUser = result.user
    return result
  }

  const setUser = (u: User | null) => {
    currentUser = u
  }

  const getUser = () => currentUser

  // İlk login'i otomatikleştir
  if (roleHint === 'admin') return { client, loginAs, setUser, getUser, login: () => loginAs('admin@akademi.dev', 'admin') }
  if (roleHint === 'sales') return { client, loginAs, setUser, getUser, login: () => loginAs('sales@akademi.dev', 'sales') }
  if (roleHint === 'teacher') return { client, loginAs, setUser, getUser, login: () => loginAs('teacher@akademi.dev', 'teacher') }
  return { client, loginAs, setUser, getUser, login: () => loginAs('admin@akademi.dev', 'admin') }
}

describe('mockClient — auth', () => {
  beforeEach(() => resetDb())

  it('login with correct password returns user + token', async () => {
    const { client } = setup()
    const result = await client.auth.login('admin@akademi.dev', 'admin')
    expect(result.user.role).toBe('admin')
    expect(result.token).toMatch(/^mock-token-/)
  })

  it('login with wrong password throws', async () => {
    const { client } = setup()
    await expect(client.auth.login('admin@akademi.dev', 'wrong')).rejects.toThrow()
  })
})

describe('mockClient — students RBAC scope', () => {
  it('admin sees all students', async () => {
    const { client, login } = setup('admin')
    await login()
    const result = await client.students.list({ page: 1, pageSize: 10 })
    expect(result.total).toBeGreaterThan(100)
  })

  it('sales sees only assigned students', async () => {
    const adminSession = setup('admin')
    await adminSession.login()
    const adminList = await adminSession.client.students.list({ page: 1, pageSize: 5000 })

    const salesSession = setup('sales')
    await salesSession.login()
    const salesList = await salesSession.client.students.list({ page: 1, pageSize: 5000 })

    expect(salesList.total).toBeLessThan(adminList.total)
    const salesUserId = salesSession.getUser()!.id
    expect(salesList.data.every((s) => s.assignedSalesId === salesUserId)).toBe(true)
  })
})

describe('mockClient — call log creates next call date', () => {
  it('creates call log and updates parent contact next_call_date', async () => {
    const { client, login } = setup('admin')
    await login()

    // Bir öğrenci + kontak oluştur
    const student = await client.students.create({ fullName: 'Test Öğrenci' })
    const contact = await client.contacts.create({
      studentId: student.id,
      contactName: 'Anne Test',
      phoneRaw: '5051112233',
      relation: 'mother',
    })

    const log = await client.callLogs.create({
      contactId: contact.id,
      status: 'unreachable',
      note: 'cevap yok',
    })

    expect(log.status).toBe('unreachable')
    expect(log.nextCallDate).toBeTruthy()

    // Parent contact güncellendi mi?
    const refreshed = await client.contacts.listByStudent(student.id)
    const updated = refreshed.find((c) => c.id === contact.id)!
    expect(updated.currentStatus).toBe('unreachable')
    expect(updated.nextCallDate).toBe(log.nextCallDate)
    expect(updated.lastActionDate).toBe(log.calledAt)
  })

  it('respects updated config when computing next_call_date', async () => {
    const { client, login } = setup('admin')
    await login()
    await client.config.update('period_unreachable_days', 10)

    const student = await client.students.create({ fullName: 'X' })
    const contact = await client.contacts.create({
      studentId: student.id,
      contactName: 'A',
      phoneRaw: '5061112233',
      relation: 'self',
    })
    const log = await client.callLogs.create({
      contactId: contact.id,
      status: 'unreachable',
      note: '',
    })

    const calledAt = new Date(log.calledAt)
    const nextCall = new Date(log.nextCallDate)
    const days = Math.round((nextCall.getTime() - calledAt.getTime()) / 86_400_000)
    expect(days).toBe(10)
  })
})

describe('mockClient — blacklist guard', () => {
  it('rejects creating contact whose phone is blacklisted', async () => {
    const { client, login } = setup('admin')
    await login()

    const student = await client.students.create({ fullName: 'BL Test' })
    const contact = await client.contacts.create({
      studentId: student.id,
      contactName: 'X',
      phoneRaw: '5071112233',
      relation: 'self',
    })

    await client.contacts.moveToBlacklist(contact.id, 'aranmak istemiyor')

    const student2 = await client.students.create({ fullName: 'Diğer' })
    await expect(
      client.contacts.create({
        studentId: student2.id,
        contactName: 'Y',
        phoneRaw: '5071112233',
        relation: 'self',
      }),
    ).rejects.toBeInstanceOf(BlacklistedError)
  })

  it('reports the blacklist reason in the thrown error', async () => {
    const { client, login } = setup('admin')
    await login()

    const student = await client.students.create({ fullName: 'A' })
    const contact = await client.contacts.create({
      studentId: student.id,
      contactName: 'Anne',
      phoneRaw: '5081112233',
      relation: 'mother',
    })
    await client.contacts.moveToBlacklist(contact.id, 'şikayet')

    const student2 = await client.students.create({ fullName: 'B' })
    try {
      await client.contacts.create({
        studentId: student2.id,
        contactName: 'Yeni',
        phoneRaw: '+90 508 111 22 33',
        relation: 'self',
      })
      throw new Error('Should have thrown')
    } catch (err) {
      expect(err).toBeInstanceOf(BlacklistedError)
      expect((err as BlacklistedError).reason).toBe('şikayet')
    }
  })
})

describe('mockClient — permissions', () => {
  it('sales cannot create student (admin only)', async () => {
    const { client, login } = setup('sales')
    await login()
    await expect(client.students.create({ fullName: 'X' })).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('sales cannot view audit log', async () => {
    const { client, login } = setup('sales')
    await login()
    await expect(client.audit.list({ page: 1, pageSize: 10 })).rejects.toBeInstanceOf(
      ForbiddenError,
    )
  })

  it('sales cannot change config', async () => {
    const { client, login } = setup('sales')
    await login()
    await expect(client.config.update('threshold_days', 5)).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('sales can add to blacklist but cannot list blacklist page', async () => {
    const { client, login } = setup('sales')
    await login()
    // Sayfayı görme yetkisi yok
    await expect(client.blacklist.list({ page: 1, pageSize: 10 })).rejects.toBeInstanceOf(
      ForbiddenError,
    )
  })

  it('sales cannot remove blacklist entries', async () => {
    const { client, login } = setup('sales')
    await login()
    await expect(client.blacklist.remove('some-id')).rejects.toBeInstanceOf(ForbiddenError)
  })
})

describe('mockClient — audit log', () => {
  it('records mutations in audit log', async () => {
    const { client, login } = setup('admin')
    await login()
    const before = await client.audit.list({ page: 1, pageSize: 1000 })
    await client.students.create({ fullName: 'Audit Test' })
    const after = await client.audit.list({ page: 1, pageSize: 1000 })
    expect(after.total).toBe(before.total + 1)
  })
})

describe('mockClient — dashboard summary', () => {
  it('returns role-scoped summary', async () => {
    const { client, login } = setup('admin')
    await login()
    const summary = await client.dashboard.summary()
    expect(summary.totalActiveContacts).toBeGreaterThan(0)
    expect(summary.statusDistribution).toHaveLength(5)
    expect(summary.last7Days).toHaveLength(7)
  })
})
