import type { AuditAction } from '@/domain'
import { AUDIT_ACTION_LABELS } from '@/domain'
import { Badge } from '@/components/ui/badge'
import { useActionPalette } from '@/hooks/useAppearance'
import { paletteStyle } from '@/lib/badgeColors'
import { cn } from '@/lib/cn'

interface AuditActionBadgeProps {
  action: AuditAction
  className?: string
}

export function AuditActionBadge({ action, className }: AuditActionBadgeProps) {
  const palette = useActionPalette(action)
  return (
    <Badge
      className={cn('border-transparent', className)}
      style={paletteStyle(palette)}
    >
      {AUDIT_ACTION_LABELS[action]}
    </Badge>
  )
}
