import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '@/domain'
import { useAuthStore } from '@/store/authStore'
import { hasAnyPermission, hasAnyRole, type Permission } from '@/lib/rbac'

interface ProtectedRouteProps {
  roles?: Role[]
  permissions?: Permission[]
}

export function ProtectedRoute({ roles, permissions }: ProtectedRouteProps) {
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  }

  if (roles && !hasAnyRole(user.role, roles)) {
    return <Navigate to="/forbidden" replace />
  }

  if (permissions && !hasAnyPermission(user.role, permissions)) {
    return <Navigate to="/forbidden" replace />
  }

  return <Outlet />
}
