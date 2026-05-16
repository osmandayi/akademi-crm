export type Id = string

export type IsoDate = string

export interface ListParams {
  page: number
  pageSize: number
  search?: string
  filters?: Record<string, unknown>
  sort?: { field: string; dir: 'asc' | 'desc' }
}

export interface Paginated<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}

export type AlertLevel = 'overdue' | 'soon' | 'ok' | 'none'
