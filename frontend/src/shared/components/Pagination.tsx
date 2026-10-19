import { cn } from '../utils/cn'
import { IconButton } from './Button'

export interface PaginationProps {
  page: number
  totalPages: number
  total?: number
  pageSize?: number
  onPageChange: (page: number) => void
  /** Cho chọn số dòng/trang */
  onPageSizeChange?: (size: number) => void
  pageSizeOptions?: number[]
  className?: string
}

/** Trái: "Hiển thị 1–10 / 25" · phải: nút trang (DESIGN.md §7.8) */
export default function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  className,
}: PaginationProps) {
  if (totalPages <= 1 && !onPageSizeChange) return null

  const from = total && pageSize ? (page - 1) * pageSize + 1 : null
  const to = total && pageSize ? Math.min(page * pageSize, total) : null

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-body-sm text-on-surface-variant', className)}>
      <div className="flex items-center gap-3">
        {total !== undefined && from !== null ? (
          <span className="tabular-nums">
            Hiển thị {from}–{to} / {total}
          </span>
        ) : (
          <span className="tabular-nums">
            Trang {page} / {Math.max(totalPages, 1)}
          </span>
        )}
        {onPageSizeChange && pageSize && (
          <label className="flex items-center gap-1.5">
            <span>Số dòng</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-7 rounded bg-surface-container-lowest border border-outline-variant px-1.5 text-on-surface"
            >
              {pageSizeOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <IconButton icon="chevron_left" label="Trang trước" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} />
          {pageNumbers(page, totalPages).map((p, i) =>
            p === '…' ? (
              <span key={`gap-${i}`} className="w-8 text-center text-outline">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={p === page ? 'page' : undefined}
                className={cn(
                  'h-8 min-w-8 px-2 rounded-md tabular-nums transition-colors',
                  p === page ? 'bg-surface-container-highest text-on-surface font-medium' : 'hover:bg-surface-container-high',
                )}
              >
                {p}
              </button>
            ),
          )}
          <IconButton icon="chevron_right" label="Trang sau" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} />
        </div>
      )}
    </div>
  )
}

function pageNumbers(page: number, total: number): Array<number | '…'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const set = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total))
  const sorted = Array.from(set).sort((a, b) => a - b)
  const out: Array<number | '…'> = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…')
    out.push(p)
  })
  return out
}
