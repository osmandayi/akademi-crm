import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Trash2 } from 'lucide-react'
import type { BlacklistEntry, User } from '@/domain'
import { useBlacklist } from '@/hooks/useBlacklist'
import { useUsers } from '@/hooks/useUsers'
import { useTableParams } from '@/components/DataTable/useTableParams'
import { DataTable } from '@/components/DataTable/DataTable'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { BlacklistFilters } from './BlacklistFilters'
import { BlacklistDetailDialog } from './BlacklistDetailDialog'
import { RemoveBlacklistDialog } from './RemoveBlacklistDialog'
import { formatDate, formatRelative } from '@/lib/date'
import { formatPhone } from '@/lib/phone'

const FILTER_KEYS = ['addedBy', 'dateFrom', 'dateTo'] as const

type ActiveDialog =
  | { type: 'detail'; entry: BlacklistEntry }
  | { type: 'remove'; entry: BlacklistEntry }
  | null

export default function BlacklistPage() {
  const [params, setParams] = useTableParams({
    defaultPageSize: 50,
    filterKeys: FILTER_KEYS,
  })
  const [dialog, setDialog] = useState<ActiveDialog>(null)

  const blacklistQuery = useBlacklist(params)
  const usersQuery = useUsers()

  const usersById = useMemo(() => {
    const map = new Map<string, User>()
    for (const u of usersQuery.data ?? []) map.set(u.id, u)
    return map
  }, [usersQuery.data])

  const columns = useMemo<ColumnDef<BlacklistEntry, unknown>[]>(
    () => [
      {
        id: 'phoneNormalized',
        header: 'Telefon',
        cell: ({ row }) => (
          <span className="font-mono text-xs">{formatPhone(row.original.phoneNormalized)}</span>
        ),
      },
      {
        id: 'studentName',
        header: 'Öğrenci',
        cell: ({ row }) =>
          row.original.studentName ? (
            <span className="text-sm">{row.original.studentName}</span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        id: 'reason',
        header: 'Sebep',
        cell: ({ row }) => (
          <span className="block max-w-[300px] truncate text-sm" title={row.original.reason}>
            {row.original.reason}
          </span>
        ),
      },
      {
        id: 'addedBy',
        header: 'Ekleyen',
        cell: ({ row }) => (
          <Badge variant="outline" className="text-xs">
            {usersById.get(row.original.addedBy)?.name ?? 'Sistem'}
          </Badge>
        ),
      },
      {
        id: 'addedAt',
        header: 'Eklendi',
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <span className="text-xs">{formatDate(row.original.addedAt)}</span>
            <span className="text-xs text-muted-foreground" title={row.original.addedAt}>
              {formatRelative(row.original.addedAt)}
            </span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                setDialog({ type: 'detail', entry: row.original })
              }}
            >
              <Eye />
              Detay
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation()
                setDialog({ type: 'remove', entry: row.original })
              }}
            >
              <Trash2 />
              Çıkar
            </Button>
          </div>
        ),
      },
    ],
    [usersById],
  )

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Kara Liste</h1>
        <p className="text-sm text-muted-foreground">
          {blacklistQuery.data
            ? `${blacklistQuery.data.total.toLocaleString('tr-TR')} kayıt — aktif olarak eklenemeyen numaralar.`
            : 'Yükleniyor…'}
        </p>
      </header>

      <BlacklistFilters params={params} onParamsChange={setParams} />

      <DataTable
        columns={columns}
        data={blacklistQuery.data?.data ?? []}
        total={blacklistQuery.data?.total ?? 0}
        params={params}
        onParamsChange={setParams}
        loading={blacklistQuery.isLoading || blacklistQuery.isFetching}
        rowKey={(b) => b.id}
        onRowClick={(b) => setDialog({ type: 'detail', entry: b })}
        sortableColumns={['addedAt', 'phoneNormalized', 'reason']}
        emptyMessage="Filtrelere uyan kayıt yok."
      />

      {dialog?.type === 'detail' && (
        <BlacklistDetailDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          entry={dialog.entry}
        />
      )}
      {dialog?.type === 'remove' && (
        <RemoveBlacklistDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          entry={dialog.entry}
        />
      )}
    </div>
  )
}
