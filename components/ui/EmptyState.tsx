import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { SearchX, ReceiptText } from 'lucide-react'

interface EmptyStateProps {
  icon?: ReactNode
  title?: string
  description?: string
  action?: ReactNode
  className?: string
  variant?: 'default' | 'search'
}

export default function EmptyState({
  icon,
  title = 'Nothing here yet',
  description = 'Content will appear here once data is available.',
  action,
  className,
  variant = 'default',
}: EmptyStateProps) {
  const DefaultIcon = variant === 'search' ? SearchX : ReceiptText

  return (
    <div className={cn('flex flex-col items-center justify-center py-20 px-6 text-center', className)}>

      {/* Icon ring */}
      <div className="relative mb-6">
        <div
          className="w-20 h-20 rounded-2xl flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, rgba(16,185,129,.08) 0%, rgba(16,185,129,.04) 100%)',
            border: '1.5px solid rgba(16,185,129,.15)',
            boxShadow: '0 8px 24px rgba(16,185,129,.08)',
          }}
        >
          {icon || <DefaultIcon className="w-8 h-8" style={{ color: 'rgba(16,185,129,.7)' }} strokeWidth={1.5} />}
        </div>

        {/* Subtle dots */}
        <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ background: 'rgba(16,185,129,.2)' }} />
        <span className="absolute bottom-0 left-1 w-1.5 h-1.5 rounded-full" style={{ background: 'rgba(59,130,246,.2)' }} />
      </div>

      {/* Text */}
      <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--fg)' }}>
        {title}
      </h3>
      <p className="text-sm max-w-xs leading-relaxed mb-6" style={{ color: 'var(--fg-muted)' }}>
        {description}
      </p>

      {/* Action */}
      {action && <div className="flex items-center gap-3">{action}</div>}
    </div>
  )
}
