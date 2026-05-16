import { describe, it, expect } from 'vitest'
import { hasPermission, canAccessStudent } from './rbac'

describe('hasPermission', () => {
  it('admin has students.view_all', () => {
    expect(hasPermission('admin', 'students.view_all')).toBe(true)
  })

  it('teacher does not have students.view_all', () => {
    expect(hasPermission('teacher', 'students.view_all')).toBe(false)
  })

  it('teacher has students.view_assigned', () => {
    expect(hasPermission('teacher', 'students.view_assigned')).toBe(true)
  })

  it('sales has call_logs.create', () => {
    expect(hasPermission('sales', 'call_logs.create')).toBe(true)
  })

  it('sales cannot manage users', () => {
    expect(hasPermission('sales', 'users.manage')).toBe(false)
  })

  it('only admin can change config', () => {
    expect(hasPermission('admin', 'config.write')).toBe(true)
    expect(hasPermission('teacher', 'config.write')).toBe(false)
    expect(hasPermission('sales', 'config.write')).toBe(false)
  })

  it('only admin can remove from blacklist', () => {
    expect(hasPermission('admin', 'blacklist.remove')).toBe(true)
    expect(hasPermission('teacher', 'blacklist.remove')).toBe(false)
    expect(hasPermission('sales', 'blacklist.remove')).toBe(false)
  })
})

describe('canAccessStudent', () => {
  it('admin can access any student', () => {
    expect(canAccessStudent('admin', {}, 'admin-1')).toBe(true)
    expect(
      canAccessStudent('admin', { assignedSalesId: 'someone-else' }, 'admin-1'),
    ).toBe(true)
  })

  it('sales can access only assigned student', () => {
    expect(
      canAccessStudent('sales', { assignedSalesId: 'user-1' }, 'user-1'),
    ).toBe(true)
    expect(
      canAccessStudent('sales', { assignedSalesId: 'user-2' }, 'user-1'),
    ).toBe(false)
    expect(canAccessStudent('sales', {}, 'user-1')).toBe(false)
  })

  it('teacher checks assignedTeacherId', () => {
    expect(
      canAccessStudent('teacher', { assignedTeacherId: 'user-1' }, 'user-1'),
    ).toBe(true)
    expect(
      canAccessStudent('teacher', { assignedSalesId: 'user-1' }, 'user-1'),
    ).toBe(false)
  })
})
