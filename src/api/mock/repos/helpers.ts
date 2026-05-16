import type { ListParams, Paginated } from '@/domain'

export function nowIso(): string {
  return new Date().toISOString()
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export interface FilterPredicate<T> {
  (item: T): boolean
}

export interface SearchAccessor<T> {
  (item: T): string[]
}

export interface PaginateOptions<T> {
  search?: SearchAccessor<T>
  filterFn?: FilterPredicate<T>
  sortAccessors?: Record<string, (item: T) => string | number | undefined>
}

export function paginate<T>(
  items: T[],
  params: ListParams,
  options: PaginateOptions<T> = {},
): Paginated<T> {
  let result = items

  if (options.filterFn) {
    result = result.filter(options.filterFn)
  }

  if (params.search && options.search) {
    const term = params.search.toLowerCase().trim()
    if (term) {
      result = result.filter((item) =>
        options.search!(item).some((s) => s.toLowerCase().includes(term)),
      )
    }
  }

  if (params.sort && options.sortAccessors?.[params.sort.field]) {
    const accessor = options.sortAccessors[params.sort.field]
    const dir = params.sort.dir === 'desc' ? -1 : 1
    result = [...result].sort((a, b) => {
      const av = accessor(a)
      const bv = accessor(b)
      if (av === undefined && bv === undefined) return 0
      if (av === undefined) return 1
      if (bv === undefined) return -1
      if (av < bv) return -1 * dir
      if (av > bv) return 1 * dir
      return 0
    })
  }

  const total = result.length
  const page = Math.max(1, params.page)
  const pageSize = Math.max(1, params.pageSize)
  const start = (page - 1) * pageSize
  const data = result.slice(start, start + pageSize)

  return { data, total, page, pageSize }
}
