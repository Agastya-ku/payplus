import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PaginationProps {
  currentPage: number
  totalPages: number
  buildHref: (page: number) => string
  className?: string
}

export default function Pagination({ currentPage, totalPages, buildHref, className }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages: (number | 'ellipsis')[] = []
  const delta = 2
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i)

  const left  = Math.max(2, currentPage - delta)
  const right = Math.min(totalPages - 1, currentPage + delta)

  pages.push(1)
  if (left > 2) pages.push('ellipsis')
  pages.push(...range(left, right))
  if (right < totalPages - 1) pages.push('ellipsis')
  if (totalPages > 1) pages.push(totalPages)

  const pageBtn =
    'w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium transition-all'

  return (
    <div className={cn('flex items-center gap-1', className)}>

      {/* Prev */}
      {currentPage > 1 ? (
        <Link
          href={buildHref(currentPage - 1)}
          className={pageBtn}
          style={{ background: 'var(--surface)', border: '1.5px solid var(--card-border)', color: 'var(--fg-muted)' }}
          aria-label="Previous page"
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLElement
            el.style.borderColor = '#10B981'
            el.style.color = '#10B981'
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLElement
            el.style.borderColor = 'var(--card-border)'
            el.style.color = 'var(--fg-muted)'
          }}
        >
          <ChevronLeft className="w-4 h-4" />
        </Link>
      ) : (
        <span
          className={cn(pageBtn, 'opacity-30 cursor-not-allowed')}
          style={{ background: 'var(--surface)', border: '1.5px solid var(--card-border)', color: 'var(--fg-muted)' }}
        >
          <ChevronLeft className="w-4 h-4" />
        </span>
      )}

      {/* Page numbers */}
      {pages.map((p, i) =>
        p === 'ellipsis' ? (
          <span
            key={`el-${i}`}
            className="w-8 h-8 flex items-center justify-center text-sm"
            style={{ color: 'var(--fg-muted)' }}
          >
            …
          </span>
        ) : (
          <Link
            key={p}
            href={buildHref(p as number)}
            className={pageBtn}
            style={
              p === currentPage
                ? { background: '#10B981', color: '#fff', fontWeight: 700 }
                : { background: 'var(--surface)', border: '1.5px solid var(--card-border)', color: 'var(--fg-muted)' }
            }
            aria-label={`Page ${p}`}
            aria-current={p === currentPage ? 'page' : undefined}
            onMouseEnter={e => {
              if (p !== currentPage) {
                const el = e.currentTarget as HTMLElement
                el.style.borderColor = '#10B981'
                el.style.color = '#10B981'
              }
            }}
            onMouseLeave={e => {
              if (p !== currentPage) {
                const el = e.currentTarget as HTMLElement
                el.style.borderColor = 'var(--card-border)'
                el.style.color = 'var(--fg-muted)'
              }
            }}
          >
            {p}
          </Link>
        )
      )}

      {/* Next */}
      {currentPage < totalPages ? (
        <Link
          href={buildHref(currentPage + 1)}
          className={pageBtn}
          style={{ background: 'var(--surface)', border: '1.5px solid var(--card-border)', color: 'var(--fg-muted)' }}
          aria-label="Next page"
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLElement
            el.style.borderColor = '#10B981'
            el.style.color = '#10B981'
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLElement
            el.style.borderColor = 'var(--card-border)'
            el.style.color = 'var(--fg-muted)'
          }}
        >
          <ChevronRight className="w-4 h-4" />
        </Link>
      ) : (
        <span
          className={cn(pageBtn, 'opacity-30 cursor-not-allowed')}
          style={{ background: 'var(--surface)', border: '1.5px solid var(--card-border)', color: 'var(--fg-muted)' }}
        >
          <ChevronRight className="w-4 h-4" />
        </span>
      )}
    </div>
  )
}
