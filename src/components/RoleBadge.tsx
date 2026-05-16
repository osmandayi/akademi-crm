import type { Role } from '@/domain'
import { Badge } from '@/components/ui/badge'
import { useRolePalette } from '@/hooks/useAppearance'
import { paletteStyle } from '@/lib/badgeColors'
import { getRoleLabel } from '@/routes/navigation'
import { cn } from '@/lib/cn'

interface RoleBadgeProps {
  role: Role
  className?: string
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const palette = useRolePalette(role)
  return (
    <Badge
      className={cn('border-transparent', className)}
      style={paletteStyle(palette)}
    >
      {getRoleLabel(role)}
    </Badge>
  )
}
