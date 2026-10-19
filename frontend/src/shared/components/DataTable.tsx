import { ReactNode } from 'react'
import { cn } from '../utils/cn'
import { EmptyState, ErrorState, SkeletonRows } from './States'

export interface Column<T> {
  key: string
  header: ReactNode
  render: (row: T) => ReactNode
  /** Số, dung lượng, thời lượng, hành động → right */
  align?: 'left' | 'right'
  /** Ẩn cột này trong dạng thẻ mobile */
  hideOnMobile?: boolean
  /** Cột chính: làm tiêu đề thẻ trên mobile */
  primary?: boolean
  className?: string
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[] | undefined
  rowKey: (row: T) => string
  onRowClick?: (row: T) => void
  loading?: boolean
  error?: unknown
  onRetry?: () => void
  empty?: ReactNode
  /** Phân trang hoặc nội dung chân bảng */
  footer?: ReactNode
  className?: string
}

/**
 * Bảng chuẩn (DESIGN.md §7.5): desktop là bảng, < md chuyển thành danh sách thẻ.
 * Luôn có 3 trạng thái: skeleton, rỗng, lỗi + thử lại.
 */
export default function DataTable<T>({ columns, rows, rowKey, onRowClick, loading, error, onRetry, empty, footer, className }: DataTableProps<T>) {
  const primaryCol = columns.find((c) => c.primary) ?? columns[0]

  let body: ReactNode
  if (loading && !rows) {
    body = <SkeletonRows />
  } else if (error && !rows) {
    body = <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={onRetry} />
  } else if (!rows || rows.length === 0) {
    body = empty ?? <EmptyState compact title="Chưa có dữ liệu" />
  } else {
    body = (
      <>
        {/* Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-surface-container">
                {columns.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={cn(
                      'h-10 px-4 text-label-md uppercase tracking-wide text-on-surface-variant font-medium whitespace-nowrap',
                      c.align === 'right' ? 'text-right' : 'text-left',
                      c.className,
                    )}
                  >
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'h-12 border-t border-outline-variant transition-colors duration-150',
                    onRowClick ? 'cursor-pointer hover:bg-surface-container' : 'hover:bg-surface-container/60',
                  )}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        'px-4 py-2 text-body-md text-on-surface align-middle',
                        c.align === 'right' && 'text-right tabular-nums',
                        c.className,
                      )}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile: danh sách thẻ */}
        <ul className="md:hidden divide-y divide-outline-variant">
          {rows.map((row) => (
            <li
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn('p-4 flex flex-col gap-2', onRowClick && 'cursor-pointer active:bg-surface-container')}
            >
              <div className="text-body-md text-on-surface font-medium min-w-0">{primaryCol.render(row)}</div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                {columns
                  .filter((c) => c !== primaryCol && !c.hideOnMobile)
                  .map((c) => (
                    <div key={c.key} className="flex flex-col gap-0.5 min-w-0">
                      <dt className="text-label-sm uppercase tracking-wide text-outline">{c.header}</dt>
                      <dd className="text-body-sm text-on-surface min-w-0">{c.render(row)}</dd>
                    </div>
                  ))}
              </dl>
            </li>
          ))}
        </ul>
      </>
    )
  }

  return (
    <div className={cn('bg-surface-container-low border border-outline-variant rounded-lg shadow-card overflow-hidden min-w-0', className)}>
      {body}
      {footer && rows && rows.length > 0 && <div className="border-t border-outline-variant">{footer}</div>}
    </div>
  )
}
