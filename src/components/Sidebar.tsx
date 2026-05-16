import { NavLink } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { hasAnyRole } from '@/lib/rbac'
import { NAV_ITEMS } from '@/routes/navigation'
import { cn } from '@/lib/cn'

export function Sidebar() {
  const { user } = useAuth()
  if (!user) return null

  const items = NAV_ITEMS.filter((item) => hasAnyRole(user.role, item.roles))

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-card md:flex md:flex-col">
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm font-semibold">Akademi CRM</div>
          <div className="text-xs text-muted-foreground">Prototip</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t px-6 py-3 text-xs text-muted-foreground">
        Veriler mock — yenileme sonrası kalıcı.
      </div>
    </aside>
  )
}
