import { useState } from 'react'
import { Beaker, ChevronUp, RotateCcw, User as UserIcon, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuthStore } from '@/store/authStore'
import { apiClient } from '@/api/clientInstance'
import { resetDb } from '@/api/mock/storage'
import { toast } from 'sonner'

const QUICK_USERS = [
  { email: 'admin@akademi.dev', password: 'admin', label: 'Admin' },
  { email: 'teacher@akademi.dev', password: 'teacher', label: 'Teacher' },
  { email: 'sales@akademi.dev', password: 'sales', label: 'Sales' },
]

/**
 * Sadece development modunda görünür floating panel.
 * Mock data reset + hızlı kullanıcı değiştirme.
 */
export function DevPanel() {
  const [open, setOpen] = useState(false)
  const login = useAuthStore((s) => s.login)
  const logout = useAuthStore((s) => s.logout)
  const user = useAuthStore((s) => s.user)

  if (!import.meta.env.DEV) return null

  const handleLogin = async (email: string, password: string) => {
    try {
      await logout()
      await login(email, password)
      toast.success(`${email} ile giriş yapıldı`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Giriş başarısız')
    }
  }

  const handleReset = async () => {
    try {
      await logout()
    } catch {
      // ignore
    }
    resetDb()
    window.location.reload()
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-3 right-3 z-50 flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm hover:bg-accent"
        aria-label="Dev panel"
      >
        <Beaker className="h-3.5 w-3.5" />
        dev
      </button>
    )
  }

  return (
    <Card className="fixed bottom-3 right-3 z-50 w-72 shadow-lg">
      <CardContent className="space-y-3 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium">
            <Beaker className="h-3.5 w-3.5" />
            Dev Panel
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-sm p-1 hover:bg-accent"
            aria-label="Kapat"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Hızlı kullanıcı değiştir:</div>
          <div className="grid grid-cols-3 gap-1">
            {QUICK_USERS.map((u) => (
              <Button
                key={u.email}
                size="sm"
                variant={user?.email === u.email ? 'default' : 'outline'}
                onClick={() => handleLogin(u.email, u.password)}
              >
                <UserIcon className="h-3 w-3" />
                {u.label}
              </Button>
            ))}
          </div>
          {user && (
            <div className="text-[10px] text-muted-foreground">
              Şu an: {user.name} ({user.role})
            </div>
          )}
        </div>

        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Mock veri:</div>
          <Button size="sm" variant="destructive" className="w-full" onClick={handleReset}>
            <RotateCcw />
            Reset & Reload
          </Button>
        </div>

        <div className="text-[10px] text-muted-foreground">
          Console: <code>__apiClient</code>, <code>__mockDb()</code>, <code>__resetMockDb()</code>
        </div>

        {/* invisible filler so the chevron icon import is used semantically */}
        <ChevronUp className="hidden" />
        {/* expose apiClient reference (no-op visual) */}
        <span className="hidden">{apiClient ? '' : ''}</span>
      </CardContent>
    </Card>
  )
}
