import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ListParams } from '@/domain'

interface UseTableParamsOptions {
  defaultPageSize?: number
  /** Sadece bu anahtarları filtre olarak URL'den oku. Diğer URL paramları korunur. */
  filterKeys?: readonly string[]
}

/**
 * URL'i ListParams ile senkronize eder. URL paylaşılabilir filtre/sayfa state'i sağlar.
 */
export function useTableParams(options: UseTableParamsOptions = {}) {
  const { defaultPageSize = 50, filterKeys = [] } = options
  const [searchParams, setSearchParams] = useSearchParams()

  const params = useMemo<ListParams>(() => {
    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const pageSize = Math.max(1, Number(searchParams.get('pageSize')) || defaultPageSize)
    const search = searchParams.get('q') ?? undefined
    const sortField = searchParams.get('sort') ?? undefined
    const sortDir = (searchParams.get('dir') ?? 'asc') as 'asc' | 'desc'
    const sort = sortField ? { field: sortField, dir: sortDir } : undefined

    const filters: Record<string, unknown> = {}
    for (const key of filterKeys) {
      const value = searchParams.getAll(key)
      if (value.length > 1) {
        filters[key] = value
      } else if (value.length === 1) {
        filters[key] = value[0]
      }
    }

    return { page, pageSize, search, sort, filters: Object.keys(filters).length ? filters : undefined }
  }, [searchParams, defaultPageSize, filterKeys])

  const setParams = useCallback(
    (next: ListParams) => {
      const newSp = new URLSearchParams(searchParams)
      newSp.set('page', String(next.page))
      newSp.set('pageSize', String(next.pageSize))
      if (next.search) newSp.set('q', next.search)
      else newSp.delete('q')
      if (next.sort) {
        newSp.set('sort', next.sort.field)
        newSp.set('dir', next.sort.dir)
      } else {
        newSp.delete('sort')
        newSp.delete('dir')
      }
      for (const key of filterKeys) {
        newSp.delete(key)
        const v = next.filters?.[key]
        if (Array.isArray(v)) {
          for (const item of v) newSp.append(key, String(item))
        } else if (v !== undefined && v !== null && v !== '') {
          newSp.set(key, String(v))
        }
      }
      setSearchParams(newSp, { replace: false })
    },
    [searchParams, setSearchParams, filterKeys],
  )

  return [params, setParams] as const
}
