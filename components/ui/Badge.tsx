import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold' | 'emerald'

interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
  dot?: boolean
}

const variantCls: Record<BadgeVariant, string> = {
  success: 'badge-success',
  warning: 'badge-warning',
  danger:  'badge-danger',
  info:    'badge-info',
  neutral: 'badge-neutral',
  gold:    'badge-gold',
  emerald: 'badge-emerald',
}

const dotColor: Record<BadgeVariant, string> = {
  success: '#22C55E',
  warning: '#F59E0B',
  danger:  '#EF4444',
  info:    '#3B82F6',
  neutral: '#94A3B8',
  gold:    '#D97706',
  emerald: '#10B981',
}

export default function Badge({ variant = 'neutral', children, className, dot }: BadgeProps) {
  return (
    <span className={cn('badge', variantCls[variant], className)}>
      {dot && (
        <span
          className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ background: dotColor[variant] }}
        />
      )}
      {children}
    </span>
  )
}

export function statusVariant(status: string): BadgeVariant {
  switch (status?.toUpperCase()) {
    case 'SUCCESS':  return 'success'
    case 'PENDING':  return 'warning'
    case 'FAILED':   return 'danger'
    case 'REVERSED': return 'info'
    case 'DISPUTED': return 'warning'
    default:         return 'neutral'
  }
}
