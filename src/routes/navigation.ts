import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard,
  Users,
  Ban,
  History,
  Settings,
  FileSpreadsheet,
  UserCog,
} from 'lucide-react'
import type { Role } from '@/domain'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  roles: Role[]
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['admin', 'teacher', 'sales'],
  },
  {
    to: '/students',
    label: 'Öğrenciler',
    icon: Users,
    roles: ['admin', 'teacher', 'sales'],
  },
  {
    to: '/blacklist',
    label: 'Kara Liste',
    icon: Ban,
    roles: ['admin'],
  },
  {
    to: '/csv',
    label: 'CSV İçe/Dışa Aktar',
    icon: FileSpreadsheet,
    roles: ['admin'],
  },
  {
    to: '/admin/users',
    label: 'Kullanıcılar',
    icon: UserCog,
    roles: ['admin'],
  },
  {
    to: '/admin/config',
    label: 'Ayarlar',
    icon: Settings,
    roles: ['admin'],
  },
  {
    to: '/admin/audit',
    label: 'Denetim Kayıtları',
    icon: History,
    roles: ['admin'],
  },
]

export function getRoleLabel(role: Role): string {
  switch (role) {
    case 'admin':
      return 'Yönetici'
    case 'teacher':
      return 'Öğretmen'
    case 'sales':
      return 'Satış Danışmanı'
  }
}
