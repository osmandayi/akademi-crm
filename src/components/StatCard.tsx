import type { ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/cn'

const iconWrap = cva('flex h-10 w-10 items-center justify-center rounded-md', {
  variants: {
    variant: {
      default: 'bg-primary/10 text-primary',
      warning: 'bg-warning/15 text-warning-foreground',
      destructive: 'bg-destructive/15 text-destructive',
      success: 'bg-success/15 text-success',
      muted: 'bg-muted text-muted-foreground',
    },
  },
  defaultVariants: { variant: 'default' },
})

interface StatCardProps extends VariantProps<typeof iconWrap> {
  title: string
  value: ReactNode
  icon: LucideIcon
  description?: string
  loading?: boolean
  className?: string
}

export function StatCard({
  title,
  value,
  icon: Icon,
  description,
  variant,
  loading,
  className,
}: StatCardProps) {
  return (
    <Card className={className}>
      <CardContent className="flex items-center gap-4 p-4">
        <div className={iconWrap({ variant })}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {title}
          </div>
          {loading ? (
            <div className="mt-1 h-7 w-16 animate-pulse rounded bg-muted" />
          ) : (
            <div className="text-2xl font-semibold tabular-nums">{value}</div>
          )}
          {description && (
            <div className={cn('mt-0.5 text-xs text-muted-foreground')}>{description}</div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
