import type { Role } from '@/domain/user'

/**
 * Permission anahtarı: "<resource>.<action>".
 * Yeni izin eklenirken hem burada hem PERMISSION_MATRIX'te tanımlanmalı.
 */
export type Permission =
  | 'students.view_all'
  | 'students.view_assigned'
  | 'students.create'
  | 'students.edit_all'
  | 'students.edit_assigned'
  | 'students.assign'
  | 'students.delete'
  | 'contacts.create'
  | 'contacts.edit'
  | 'call_logs.create'
  | 'blacklist.view'
  | 'blacklist.add'
  | 'blacklist.remove'
  | 'config.read'
  | 'config.write'
  | 'users.manage'
  | 'audit.view'
  | 'csv.import'
  | 'csv.export'
  | 'dashboard.view_all'
  | 'dashboard.view_assigned'

const ADMIN: Permission[] = [
  'students.view_all',
  'students.create',
  'students.edit_all',
  'students.assign',
  'students.delete',
  'contacts.create',
  'contacts.edit',
  'call_logs.create',
  'blacklist.view',
  'blacklist.add',
  'blacklist.remove',
  'config.read',
  'config.write',
  'users.manage',
  'audit.view',
  'csv.import',
  'csv.export',
  'dashboard.view_all',
]

// Not: Teacher/Sales kendi atanan kontaklarını kara listeye EKLEYEBİLİR
// ('blacklist.add'). Ancak kara liste listesini görme, düzenleme ve kayıt çıkarma
// sadece admin yetkisindedir — kayıtlar denetim altındadır.
const TEACHER: Permission[] = [
  'students.view_assigned',
  'students.edit_assigned',
  'contacts.create',
  'contacts.edit',
  'call_logs.create',
  'blacklist.add',
  'dashboard.view_assigned',
]

const SALES: Permission[] = [
  'students.view_assigned',
  'students.edit_assigned',
  'contacts.create',
  'contacts.edit',
  'call_logs.create',
  'blacklist.add',
  'dashboard.view_assigned',
]

export const PERMISSION_MATRIX: Record<Role, Set<Permission>> = {
  admin: new Set(ADMIN),
  teacher: new Set(TEACHER),
  sales: new Set(SALES),
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return PERMISSION_MATRIX[role].has(permission)
}

export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p))
}

export function hasAnyRole(role: Role, allowed: Role[]): boolean {
  return allowed.includes(role)
}

/** Sales/Teacher'ın bir öğrenciye dokunabilmesi için atanmış olması gerekir. */
export function canAccessStudent(
  role: Role,
  assignment: { assignedSalesId?: string; assignedTeacherId?: string },
  userId: string,
): boolean {
  if (role === 'admin') return true
  if (role === 'sales') return assignment.assignedSalesId === userId
  if (role === 'teacher') return assignment.assignedTeacherId === userId
  return false
}
