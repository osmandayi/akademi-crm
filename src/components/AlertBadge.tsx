import { AlertCircle, AlertTriangle, CircleDot } from 'lucide-react'
import type { AlertLevel } from '@/domain'
import { cn } from '@/lib/cn'

interface AlertBadgeProps {
  level: AlertLevel
  /** "soon" ve "overdue" için sayı (gün) — tooltip bilgisi */
  daysLabel?: string
  className?: string
}

export function AlertBadge({ level, daysLabel, className }: AlertBadgeProps) {
  if (level === 'none' || level === 'ok') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 text-xs text-muted-foreground',
          className,
        )}
        title={level === 'ok' ? 'Periyot uygun' : 'Henüz arama planlanmadı'}
      >
        <CircleDot className="h-3.5 w-3.5" />
        {level === 'ok' ? 'uygun' : '—'}
      </span>
    )
  }

  if (level === 'soon') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-md bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning-foreground',
          className,
        )}
        title={daysLabel ?? 'Yakında aranacak'}
      >
        <AlertTriangle className="h-3.5 w-3.5" />
        {daysLabel ?? 'yakında'}
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md bg-destructive/15 px-2 py-0.5 text-xs font-medium text-destructive',
        className,
      )}
      title={daysLabel ?? 'Gecikmiş'}
    >
      <AlertCircle className="h-3.5 w-3.5" />
      {daysLabel ?? 'gecikmiş'}
    </span>
  )
}
