import type { ReactNode } from 'react'
import type { Role } from '@/domain'
import { useAuthStore } from '@/store/authStore'
import { hasAnyPermission, hasAnyRole, type Permission } from '@/lib/rbac'

interface RoleGuardProps {
  roles?: Role | Role[]
  permissions?: Permission | Permission[]
  fallback?: ReactNode
  children: ReactNode
}

/**
 * Children'i sadece kullanıcı belirtilen rol VE permission'a sahipse render eder.
 */
export function RoleGuard({ roles, permissions, fallback = null, children }: RoleGuardProps) {
  const role = useAuthStore((s) => s.user?.role)
  if (!role) return <>{fallback}</>

  if (roles) {
    const allowedRoles = Array.isArray(roles) ? roles : [roles]
    if (!hasAnyRole(role, allowedRoles)) return <>{fallback}</>
  }

  if (permissions) {
    const required = Array.isArray(permissions) ? permissions : [permissions]
    if (!hasAnyPermission(role, required)) return <>{fallback}</>
  }

  return <>{children}</>
}
