import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye } from 'lucide-react'
import type { AuditLog, User } from '@/domain'
import { useAuditLogs } from '@/hooks/useAudit'
import { useUsers } from '@/hooks/useUsers'
import { useTableParams } from '@/components/DataTable/useTableParams'
import { DataTable } from '@/components/DataTable/DataTable'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AuditActionBadge } from '@/components/AuditActionBadge'
import { AuditFilters } from './AuditFilters'
import { AuditDetailDialog } from './AuditDetailDialog'
import { formatDateTime, formatRelative } from '@/lib/date'

const FILTER_KEYS = ['userId', 'action', 'entityType', 'dateFrom', 'dateTo'] as const

export default function AuditLogPage() {
  const [params, setParams] = useTableParams({
    defaultPageSize: 50,
    filterKeys: FILTER_KEYS,
  })
  const [selected, setSelected] = useState<AuditLog | null>(null)

  const query = useAuditLogs(params)
  const usersQuery = useUsers()

  const usersById = useMemo(() => {
    const map = new Map<string, User>()
    for (const u of usersQuery.data ?? []) map.set(u.id, u)
    return map
  }, [usersQuery.data])

  const columns = useMemo<ColumnDef<AuditLog, unknown>[]>(
    () => [
      {
        id: 'at',
        header: 'Tarih',
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <span className="text-xs" title={row.original.at}>
              {formatDateTime(row.original.at)}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatRelative(row.original.at)}
            </span>
          </div>
        ),
      },
      {
        id: 'userId',
        header: 'Kullanıcı',
        cell: ({ row }) => (
          <span className="text-sm">{usersById.get(row.original.userId)?.name ?? row.original.userId}</span>
        ),
      },
      {
        id: 'action',
        header: 'Aksiyon',
        cell: ({ row }) => <AuditActionBadge action={row.original.action} className="text-xs" />,
      },
      {
        id: 'entityType',
        header: 'Entity',
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <Badge variant="outline" className="text-xs">
              {row.original.entityType}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground" title={row.original.entityId}>
              {row.original.entityId.length > 14
                ? `${row.original.entityId.slice(0, 14)}…`
                : row.original.entityId}
            </span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              setSelected(row.original)
            }}
          >
            <Eye />
            Detay
          </Button>
        ),
      },
    ],
    [usersById],
  )

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Denetim Kayıtları</h1>
        <p className="text-sm text-muted-foreground">
          {query.data
            ? `${query.data.total.toLocaleString('tr-TR')} kayıt — tüm mutasyonlar otomatik loglanır.`
            : 'Yükleniyor…'}
        </p>
      </header>

      <AuditFilters params={params} onParamsChange={setParams} />

      <DataTable
        columns={columns}
        data={query.data?.data ?? []}
        total={query.data?.total ?? 0}
        params={params}
        onParamsChange={setParams}
        loading={query.isLoading || query.isFetching}
        rowKey={(a) => a.id}
        onRowClick={(a) => setSelected(a)}
        sortableColumns={['at']}
        emptyMessage="Filtrelere uyan kayıt yok."
      />

      {selected && (
        <AuditDetailDialog
          open
          onOpenChange={(o) => !o && setSelected(null)}
          entry={selected}
        />
      )}
    </div>
  )
}
