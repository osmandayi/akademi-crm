import { useAuth } from '@/hooks/useAuth'
import { AdminDashboard } from './AdminDashboard'
import { SalesDashboard } from './SalesDashboard'
import { TeacherDashboard } from './TeacherDashboard'

export default function DashboardPage() {
  const { user } = useAuth()
  if (!user) return null
  if (user.role === 'admin') return <AdminDashboard />
  if (user.role === 'teacher') return <TeacherDashboard />
  return <SalesDashboard />
}
