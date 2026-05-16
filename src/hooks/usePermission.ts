import { useAuthStore } from '@/store/authStore'
import { hasAnyPermission, hasAnyRole, hasPermission, type Permission } from '@/lib/rbac'
import type { Role } from '@/domain'

export function usePermission(permission: Permission | Permission[]): boolean {
  const role = useAuthStore((s) => s.user?.role)
  if (!role) return false
  if (Array.isArray(permission)) return hasAnyPermission(role, permission)
  return hasPermission(role, permission)
}

export function useRole(roles: Role | Role[]): boolean {
  const role = useAuthStore((s) => s.user?.role)
  if (!role) return false
  return hasAnyRole(role, Array.isArray(roles) ? roles : [roles])
}
