import { CheckCircle2, Clock, PhoneMissed, PhoneOff, PhoneCall } from 'lucide-react'
import type { CallStatus } from '@/domain'
import { CALL_STATUS_LABELS } from '@/domain'
import { Badge } from '@/components/ui/badge'
import type { BadgeProps } from '@/components/ui/badge'
import { cn } from '@/lib/cn'

const STATUS_META: Record<
  CallStatus,
  { icon: typeof Clock; variant: BadgeProps['variant']; className?: string }
> = {
  talked: { icon: CheckCircle2, variant: 'success' },
  unreachable: { icon: PhoneMissed, variant: 'secondary' },
  call_later: { icon: Clock, variant: 'outline', className: 'text-primary border-primary/40' },
  wrong_number: { icon: PhoneOff, variant: 'destructive' },
  busy: { icon: PhoneCall, variant: 'warning' },
}

interface CallStatusBadgeProps {
  status: CallStatus
  className?: string
}

export function CallStatusBadge({ status, className }: CallStatusBadgeProps) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  return (
    <Badge variant={meta.variant} className={cn('gap-1', meta.className, className)}>
      <Icon className="h-3 w-3" />
      {CALL_STATUS_LABELS[status]}
    </Badge>
  )
}
