import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from '@tanstack/react-table'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { EmptyState } from './EmptyState'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Extra text the search box matches, such as money the way it is shown. */
    search?: (row: TData) => string
    numeric?: boolean
  }
}

interface Props<T> {
  columns: ColumnDef<T>[]
  rows: T[]
  /** "organizations", used in the search label and the empty text. */
  noun: string
  addLabel: string
  onAdd: () => void
  onEdit: (row: T) => void
  onDelete: (row: T) => void
  rowName: (row: T) => string
  rowHref: (row: T) => string
  filters?: ReactNode
}

/** Numbers by size, everything else by the alphabet, ignoring upper and lower case. */
function compare(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a ?? '').localeCompare(String(b ?? ''), 'en', { sensitivity: 'base' })
}

/** Search, sort, add, edit and delete. Each area passes in its own columns. */
export function DataTable<T>(props: Props<T>) {
  const { columns, rows, noun, rowName } = props
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const navigate = useNavigate()

  const table = useReactTable({
    data: rows,
    columns,
    state: { globalFilter: search, sorting },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    sortDescFirst: false,
    defaultColumn: {
      sortingFn: (a, b, columnId) => compare(a.getValue(columnId), b.getValue(columnId)),
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getColumnCanGlobalFilter: () => true,
    globalFilterFn: (row, columnId, filter: string) => {
      const cell = row.getAllCells().find((c) => c.column.id === columnId)
      const meta = cell?.column.columnDef.meta
      const text = `${row.getValue(columnId) ?? ''} ${meta?.search?.(row.original) ?? ''}`
      return text.toLowerCase().includes(filter.trim().toLowerCase())
    },
  })
  const shown = table.getRowModel().rows

  return (
    <div className="panel">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          className="input max-w-72"
          aria-label={`Search ${noun}`}
          placeholder="Search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {props.filters}
        <button type="button" className="btn-primary ml-auto" onClick={props.onAdd}>
          {props.addLabel}
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none'}
                      className={`px-2 py-2 xl:px-3 ${header.column.columnDef.meta?.numeric ? 'text-right' : ''}`}
                    >
                      <button
                        type="button"
                        className="font-semibold whitespace-nowrap text-quiet hover:text-ink"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <span aria-hidden="true" className="inline-block w-4">
                          {sorted === 'asc' ? ' ↑' : sorted === 'desc' ? ' ↓' : ''}
                        </span>
                      </button>
                    </th>
                  )
                })}
                <th className="w-28">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            ))}
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr
                key={row.id}
                className="cursor-pointer odd:bg-page/60 hover:bg-page"
                onClick={() => navigate(props.rowHref(row.original))}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={`px-2 py-2.5 xl:px-3 ${cell.column.columnDef.meta?.numeric ? 'text-right' : ''}`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
                <td className="px-2 py-1.5 text-right whitespace-nowrap">
                  {(['Edit', 'Delete'] as const).map((action) => (
                    <button
                      key={action}
                      type="button"
                      className="rounded-lg px-1.5 py-1 font-semibold text-quiet hover:bg-white hover:text-ink"
                      aria-label={`${action} ${rowName(row.original)}`}
                      onClick={(event) => {
                        event.stopPropagation()
                        if (action === 'Edit') props.onEdit(row.original)
                        else props.onDelete(row.original)
                      }}
                    >
                      {action}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 ? (
        <EmptyState text={`No ${noun} yet.`}>
          <button type="button" className="btn-primary" onClick={props.onAdd}>
            {props.addLabel}
          </button>
        </EmptyState>
      ) : (
        shown.length === 0 && <EmptyState text={`No ${noun} match.`} />
      )}
    </div>
  )
}
