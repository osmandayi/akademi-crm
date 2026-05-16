import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { ListParams, User } from '@/domain'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useDebounce } from '@/hooks/useDebounce'
import { useAuth } from '@/hooks/useAuth'
import { useUsers } from '@/hooks/useUsers'

interface StudentFiltersProps {
  params: ListParams
  onParamsChange: (next: ListParams) => void
}

const GRADES = ['9', '10', '11', '12', 'Mezun']
const SOURCES = ['Reklam', 'Referans', 'Walk-in', 'Web sitesi', 'Sosyal medya']
const ANY = '__any__'

export function StudentFilters({ params, onParamsChange }: StudentFiltersProps) {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const { data: users } = useUsers()
  const salesUsers = (users ?? []).filter((u) => u.role === 'sales')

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
    if (value === undefined || value === '' || value === ANY) delete filters[key]
    else filters[key] = value
    onParamsChange({ ...params, page: 1, filters: Object.keys(filters).length ? filters : undefined })
  }

  const grade = (params.filters?.grade as string | undefined) ?? ANY
  const source = (params.filters?.source as string | undefined) ?? ANY
  const assignedSalesId = (params.filters?.assignedSalesId as string | undefined) ?? ANY

  const hasFilters =
    !!params.search ||
    !!params.filters?.grade ||
    !!params.filters?.source ||
    !!params.filters?.assignedSalesId

  const clearAll = () => {
    setSearchInput('')
    onParamsChange({ ...params, page: 1, search: undefined, filters: undefined })
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[240px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="İsim, okul veya kaynak…"
          className="pl-9"
        />
      </div>

      <Select value={grade} onValueChange={(v) => setFilter('grade', v)}>
        <SelectTrigger className="w-[120px]">
          <SelectValue placeholder="Sınıf" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Tüm sınıflar</SelectItem>
          {GRADES.map((g) => (
            <SelectItem key={g} value={g}>
              {g}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={source} onValueChange={(v) => setFilter('source', v)}>
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Kaynak" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Tüm kaynaklar</SelectItem>
          {SOURCES.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {isAdmin && (
        <Select value={assignedSalesId} onValueChange={(v) => setFilter('assignedSalesId', v)}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Atanan Danışman" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Tüm danışmanlar</SelectItem>
            {salesUsers.map((u: User) => (
              <SelectItem key={u.id} value={u.id}>
                {u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clearAll}>
          <X className="mr-1" />
          Temizle
        </Button>
      )}
    </div>
  )
}
