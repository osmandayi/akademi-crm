import type { ColumnDef } from '@tanstack/react-table'
import { differenceInDays } from 'date-fns'
import type { AlertLevel, CallStatus, Student, User } from '@/domain'
import type { ConfigSnapshot } from '@/domain/config'
import { Badge } from '@/components/ui/badge'
import { AlertBadge } from '@/components/AlertBadge'
import { CallStatusBadge } from '@/components/CallStatusBadge'
import { formatDate, formatRelative } from '@/lib/date'
import { getAlertLevel } from '@/lib/scheduling'

function alertText(level: AlertLevel, nextCallDate: string | undefined): string {
  if (!nextCallDate) return 'planlanmadı'
  const diff = differenceInDays(new Date(nextCallDate), new Date())
  if (level === 'overdue') return `${Math.abs(diff)} gün gecikti`
  if (level === 'soon') return diff === 0 ? 'bugün' : `${diff} gün sonra`
  if (level === 'ok') return 'uygun'
  return '—'
}

export interface StudentRowEnrichment {
  primaryPhone?: string
  nextCallDate?: string
  currentStatus?: CallStatus
  lastActionDate?: string
}

interface BuildColumnsArgs {
  showAssignment: boolean
  usersById: Map<string, User>
  config: ConfigSnapshot
  enrich: (studentId: string) => StudentRowEnrichment
}

export function buildStudentColumns({
  showAssignment,
  usersById,
  config,
  enrich,
}: BuildColumnsArgs): ColumnDef<Student, unknown>[] {
  return [
    {
      id: 'fullName',
      header: 'Öğrenci',
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{row.original.fullName}</span>
          {row.original.school && (
            <span className="text-xs text-muted-foreground">{row.original.school}</span>
          )}
        </div>
      ),
    },
    {
      id: 'grade',
      header: 'Sınıf',
      cell: ({ row }) => row.original.grade ?? '—',
    },
    {
      id: 'primaryPhone',
      header: 'Birincil Telefon',
      cell: ({ row }) => {
        const { primaryPhone } = enrich(row.original.id)
        return primaryPhone ? <span className="font-mono text-xs">{primaryPhone}</span> : '—'
      },
    },
    {
      id: 'lastStatus',
      header: 'Son Durum',
      cell: ({ row }) => {
        const { currentStatus, lastActionDate } = enrich(row.original.id)
        if (!currentStatus) {
          return <span className="text-xs text-muted-foreground">henüz aranmadı</span>
        }
        return (
          <div className="flex flex-col items-start gap-1">
            <CallStatusBadge status={currentStatus} />
            <span className="text-xs text-muted-foreground" title={lastActionDate ?? ''}>
              {formatRelative(lastActionDate)}
            </span>
          </div>
        )
      },
    },
    {
      id: 'nextCallDate',
      header: 'Sıradaki Arama',
      cell: ({ row }) => {
        const { nextCallDate } = enrich(row.original.id)
        const level = getAlertLevel(nextCallDate, config.threshold_days)
        const label = alertText(level, nextCallDate)
        return (
          <div className="flex flex-col items-start gap-1">
            <AlertBadge level={level} daysLabel={label} />
            <span
              className="text-xs text-muted-foreground"
              title={nextCallDate ? formatRelative(nextCallDate) : ''}
            >
              {formatDate(nextCallDate)}
            </span>
          </div>
        )
      },
    },
    ...(showAssignment
      ? ([
          {
            id: 'assignedSales',
            header: 'Atanan Danışman',
            cell: ({ row }) => {
              const id = row.original.assignedSalesId
              if (!id) return <span className="text-xs text-muted-foreground">—</span>
              return <span className="text-xs">{usersById.get(id)?.name ?? id}</span>
            },
          },
        ] as ColumnDef<Student, unknown>[])
      : []),
    {
      id: 'tags',
      header: 'Etiketler',
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.tags.length === 0 ? (
            <span className="text-xs text-muted-foreground">—</span>
          ) : (
            row.original.tags.slice(0, 3).map((t) => (
              <Badge key={t} variant="secondary" className="text-xs">
                {t}
              </Badge>
            ))
          )}
        </div>
      ),
    },
    {
      id: 'createdAt',
      header: 'Eklendi',
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground" title={row.original.createdAt}>
          {formatRelative(row.original.createdAt)}
        </span>
      ),
    },
  ]
}
