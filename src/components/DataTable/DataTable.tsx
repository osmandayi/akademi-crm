import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ChevronLeft, ChevronRight, ChevronsUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import type { ListParams } from '@/domain'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'

interface DataTableProps<T> {
  columns: ColumnDef<T, unknown>[]
  data: T[]
  total: number
  params: ListParams
  onParamsChange: (next: ListParams) => void
  loading?: boolean
  rowKey: (row: T) => string
  onRowClick?: (row: T) => void
  emptyMessage?: string
  /** Belirtilen kolon ID'leri için sıralama destekli. */
  sortableColumns?: string[]
  pageSizeOptions?: number[]
}

export function DataTable<T>({
  columns,
  data,
  total,
  params,
  onParamsChange,
  loading,
  rowKey,
  onRowClick,
  emptyMessage = 'Kayıt bulunamadı.',
  sortableColumns,
  pageSizeOptions = [25, 50, 100, 200],
}: DataTableProps<T>) {
  const sortingState: SortingState = params.sort
    ? [{ id: params.sort.field, desc: params.sort.dir === 'desc' }]
    : []

  const table = useReactTable({
    data,
    columns,
    state: { sorting: sortingState },
    manualSorting: true,
    manualPagination: true,
    rowCount: total,
    getCoreRowModel: getCoreRowModel(),
    getRowId: rowKey,
  })

  const handleSort = (columnId: string) => {
    if (sortableColumns && !sortableColumns.includes(columnId)) return
    const current = params.sort
    let next: ListParams['sort']
    if (!current || current.field !== columnId) {
      next = { field: columnId, dir: 'asc' }
    } else if (current.dir === 'asc') {
      next = { field: columnId, dir: 'desc' }
    } else {
      next = undefined
    }
    onParamsChange({ ...params, page: 1, sort: next })
  }

  const totalPages = Math.max(1, Math.ceil(total / params.pageSize))
  const isFirstPage = params.page <= 1
  const isLastPage = params.page >= totalPages
  const start = total === 0 ? 0 : (params.page - 1) * params.pageSize + 1
  const end = Math.min(params.page * params.pageSize, total)

  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="bg-muted/30 hover:bg-muted/30">
                {headerGroup.headers.map((header) => {
                  const id = header.column.id
                  const sortable = sortableColumns?.includes(id) ?? false
                  const isActive = params.sort?.field === id
                  return (
                    <TableHead key={header.id}>
                      <button
                        type="button"
                        disabled={!sortable}
                        onClick={() => sortable && handleSort(id)}
                        className={cn(
                          'flex items-center gap-1 text-xs uppercase tracking-wide',
                          sortable ? 'hover:text-foreground' : 'cursor-default',
                        )}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sortable && (
                          <span className="text-muted-foreground">
                            {!isActive ? (
                              <ChevronsUpDown className="h-3 w-3" />
                            ) : params.sort?.dir === 'asc' ? (
                              <ArrowUp className="h-3 w-3" />
                            ) : (
                              <ArrowDown className="h-3 w-3" />
                            )}
                          </span>
                        )}
                      </button>
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`skel-${i}`}>
                  {columns.map((_c, j) => (
                    <TableCell key={j}>
                      <div className="h-4 w-full max-w-[180px] animate-pulse rounded bg-muted" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-sm text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className={cn(onRowClick && 'cursor-pointer')}
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 text-sm sm:flex-row">
        <div className="text-muted-foreground">
          {total === 0
            ? '0 kayıt'
            : `${start.toLocaleString('tr-TR')}–${end.toLocaleString('tr-TR')} / ${total.toLocaleString('tr-TR')} kayıt`}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground" htmlFor="page-size">
              Sayfa boyutu
            </label>
            <select
              id="page-size"
              value={params.pageSize}
              onChange={(e) =>
                onParamsChange({ ...params, page: 1, pageSize: Number(e.target.value) })
              }
              className="h-8 rounded-md border bg-background px-2 text-xs"
            >
              {pageSizeOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              disabled={isFirstPage || loading}
              onClick={() => onParamsChange({ ...params, page: params.page - 1 })}
              aria-label="Önceki sayfa"
            >
              <ChevronLeft />
            </Button>
            <span className="px-2 text-xs text-muted-foreground">
              Sayfa {params.page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              disabled={isLastPage || loading}
              onClick={() => onParamsChange({ ...params, page: params.page + 1 })}
              aria-label="Sonraki sayfa"
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
