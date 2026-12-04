import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'
import { TrendingUp, TrendingDown } from 'lucide-react'

type CardVariant = 'emerald' | 'amber' | 'blue' | 'rose' | 'purple'

interface StatCardProps {
  label: string
  value: string | number
  description?: string
  icon: LucideIcon
  variant?: CardVariant
  badge?: string
  trend?: { value: number; label: string }
  className?: string
}

const variantMap: Record<CardVariant, { iconBg: string; iconColor: string; valueColor: string; badgeCls: string }> = {
  emerald: { iconBg: 'rgba(16,185,129,.1)',   iconColor: '#10B981', valueColor: '#10B981', badgeCls: 'badge-emerald' },
  amber:   { iconBg: 'rgba(245,158,11,.1)',   iconColor: '#F59E0B', valueColor: '#D97706', badgeCls: 'badge-gold' },
  blue:    { iconBg: 'rgba(59,130,246,.1)',   iconColor: '#3B82F6', valueColor: '#2563EB', badgeCls: 'badge-info' },
  rose:    { iconBg: 'rgba(239,68,68,.1)',    iconColor: '#EF4444', valueColor: '#DC2626', badgeCls: 'badge-danger' },
  purple:  { iconBg: 'rgba(139,92,246,.1)',   iconColor: '#8B5CF6', valueColor: '#7C3AED', badgeCls: 'badge-info' },
}

export default function StatCard({
  label,
  value,
  description,
  icon: Icon,
  variant = 'emerald',
  badge,
  trend,
  className,
}: StatCardProps) {
  const v = variantMap[variant]
  const trendPositive = trend && trend.value >= 0

  return (
    <div className={cn(`kpi-card ${variant}`, className)}>
      {/* Top row */}
      <div className="flex items-start justify-between mb-4">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: v.iconBg }}
        >
          <Icon className="w-5 h-5" style={{ color: v.iconColor }} />
        </div>

        {badge && (
          <span className={cn('badge text-[0.65rem]', v.badgeCls)}>
            {badge}
          </span>
        )}
      </div>

      {/* Label */}
      <p
        className="text-xs font-semibold uppercase tracking-wider mb-1.5"
        style={{ color: 'var(--fg-muted)', letterSpacing: '.07em' }}
      >
        {label}
      </p>

      {/* Value */}
      <p
        className="text-[1.75rem] font-bold tracking-tight leading-none"
        style={{ color: 'var(--fg)' }}
      >
        {value}
      </p>

      {/* Description / trend */}
      {(description || trend) && (
        <div className="flex items-center gap-2 mt-2">
          {trend && (
            <span
              className="inline-flex items-center gap-1 text-xs font-semibold"
              style={{ color: trendPositive ? 'var(--success)' : 'var(--danger)' }}
            >
              {trendPositive
                ? <TrendingUp className="w-3 h-3" />
                : <TrendingDown className="w-3 h-3" />}
              {Math.abs(trend.value)}%
            </span>
          )}
          {description && (
            <p className="text-xs" style={{ color: 'var(--fg-subtle)' }}>
              {description}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
