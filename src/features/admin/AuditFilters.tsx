import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { AuditAction, AuditEntity, ListParams } from '@/domain'
import { AUDIT_ACTION_LABELS } from '@/domain'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useUsers } from '@/hooks/useUsers'
import { useDebounce } from '@/hooks/useDebounce'

interface AuditFiltersProps {
  params: ListParams
  onParamsChange: (next: ListParams) => void
}

const ANY = '__any__'

const ACTIONS: AuditAction[] = [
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

const ENTITIES: AuditEntity[] = [
  'student',
  'contact',
  'call_log',
  'blacklist',
  'config',
  'user',
  'auth',
]

export function AuditFilters({ params, onParamsChange }: AuditFiltersProps) {
  const { data: users } = useUsers()
  const [searchInput, setSearchInput] = useState(params.search ?? '')
  const debounced = useDebounce(searchInput, 300)

  useEffect(() => {
    if ((debounced || '') !== (params.search || '')) {
      onParamsChange({ ...params, page: 1, search: debounced || undefined })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  const setFilter = (key: string, value: string | undefined) => {
    const filters = { ...(params.filters ?? {}) }
    if (!value || value === ANY) delete filters[key]
    else filters[key] = value
    onParamsChange({
      ...params,
      page: 1,
      filters: Object.keys(filters).length ? filters : undefined,
    })
  }

  const userId = (params.filters?.userId as string | undefined) ?? ANY
  const action = (params.filters?.action as string | undefined) ?? ANY
  const entityType = (params.filters?.entityType as string | undefined) ?? ANY
  const dateFrom = (params.filters?.dateFrom as string | undefined) ?? ''
  const dateTo = (params.filters?.dateTo as string | undefined) ?? ''

  const hasFilters =
    !!params.search ||
    !!params.filters?.userId ||
    !!params.filters?.action ||
    !!params.filters?.entityType ||
    !!params.filters?.dateFrom ||
    !!params.filters?.dateTo

  const clearAll = () => {
    setSearchInput('')
    onParamsChange({ ...params, page: 1, search: undefined, filters: undefined })
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="relative min-w-[200px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Entity ID, action…"
          className="pl-9"
        />
      </div>

      <Select value={userId} onValueChange={(v) => setFilter('userId', v)}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Kullanıcı" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Tüm kullanıcılar</SelectItem>
          {(users ?? []).map((u) => (
            <SelectItem key={u.id} value={u.id}>
              {u.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={action} onValueChange={(v) => setFilter('action', v)}>
        <SelectTrigger className="w-[170px]">
          <SelectValue placeholder="Aksiyon" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Tüm aksiyonlar</SelectItem>
          {ACTIONS.map((a) => (
            <SelectItem key={a} value={a}>
              {AUDIT_ACTION_LABELS[a]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={entityType} onValueChange={(v) => setFilter('entityType', v)}>
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Entity" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Tümü</SelectItem>
          {ENTITIES.map((e) => (
            <SelectItem key={e} value={e}>
              {e}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">Başlangıç</label>
        <Input
          type="date"
          value={dateFrom ? dateFrom.slice(0, 10) : ''}
          onChange={(e) =>
            setFilter('dateFrom', e.target.value ? new Date(e.target.value).toISOString() : undefined)
          }
          className="w-[160px]"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">Bitiş</label>
        <Input
          type="date"
          value={dateTo ? dateTo.slice(0, 10) : ''}
          onChange={(e) => {
            if (!e.target.value) return setFilter('dateTo', undefined)
            const d = new Date(e.target.value)
            d.setHours(23, 59, 59, 999)
            setFilter('dateTo', d.toISOString())
          }}
          className="w-[160px]"
        />
      </div>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clearAll}>
          <X className="mr-1" />
          Temizle
        </Button>
      )}
    </div>
  )
}
