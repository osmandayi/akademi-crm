import { toast } from 'sonner'
import { Palette, RotateCcw } from 'lucide-react'
import type { AuditAction, BadgeColorMap, ColorValue, Role } from '@/domain'
import { AUDIT_ACTION_LABELS, DEFAULT_BADGE_COLORS } from '@/domain'

type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { PaletteSwatchPicker } from '@/components/PaletteSwatchPicker'
import { useAppearance, useUpdateAppearance } from '@/hooks/useAppearance'
import { getRoleLabel } from '@/routes/navigation'

const ROLES: Role[] = ['admin', 'teacher', 'sales']

const ACTIONS_ORDER: AuditAction[] = [
  'create',
  'update',
  'delete',
  'assign',
  'blacklist_add',
  'blacklist_remove',
  'config_change',
  'csv_import',
  'login',
  'logout',
]

export function AppearanceSection() {
  const appearance = useAppearance()
  const mutation = useUpdateAppearance()

  const updateRole = (role: Role, value: ColorValue) => {
    save({ roles: { [role]: value } })
  }

  const updateAction = (action: AuditAction, value: ColorValue) => {
    save({ actions: { [action]: value } })
  }

  const save = async (patch: DeepPartial<BadgeColorMap>) => {
    try {
      await mutation.mutateAsync(patch)
      // Sessiz başarı — sayfa zaten anında güncellenir
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kaydedilemedi')
    }
  }

  const resetAll = async () => {
    try {
      await mutation.mutateAsync({
        roles: DEFAULT_BADGE_COLORS.roles,
        actions: DEFAULT_BADGE_COLORS.actions,
      })
      toast.success('Renkler varsayılana sıfırlandı.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sıfırlama başarısız')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-base">Renk Paleti</CardTitle>
            <CardDescription>
              Rol ve denetim aksiyonu rozetlerinin renklerini özelleştirin. Değişiklikler herkese
              anında yansır.
            </CardDescription>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={resetAll} disabled={mutation.isPending}>
          <RotateCcw />
          Varsayılan
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Roller
          </div>
          {ROLES.map((role) => (
            <PaletteSwatchPicker
              key={role}
              label={getRoleLabel(role)}
              value={appearance.roles[role]}
              onChange={(k) => updateRole(role, k)}
              disabled={mutation.isPending}
            />
          ))}
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Denetim Aksiyonları
          </div>
          {ACTIONS_ORDER.map((action) => (
            <PaletteSwatchPicker
              key={action}
              label={AUDIT_ACTION_LABELS[action]}
              value={appearance.actions[action]}
              onChange={(k) => updateAction(action, k)}
              disabled={mutation.isPending}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
