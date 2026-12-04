import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { formatCurrency } from '@/lib/utils'
import { BarChart3, TrendingUp, Calendar } from 'lucide-react'

export const metadata = { title: 'Analytics' }

export default async function AnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const merchant = await prisma.merchant.findUnique({ where: { supabaseUserId: user.id } })
  if (!merchant) redirect('/login')

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  thirtyDaysAgo.setHours(0, 0, 0, 0)

  const [summaries, txnStats, appBreakdown] = await Promise.all([
    prisma.dailySummary.findMany({
      where: { merchantId: merchant.id, date: { gte: thirtyDaysAgo } },
      orderBy: { date: 'asc' },
    }),
    prisma.transaction.aggregate({
      where: { merchantId: merchant.id, paidAt: { gte: thirtyDaysAgo } },
      _sum: { amount: true },
      _count: { id: true },
      _avg: { amount: true },
      _max: { amount: true },
    }),
    prisma.transaction.groupBy({
      by: ['app'],
      where: { merchantId: merchant.id, paidAt: { gte: thirtyDaysAgo } },
      _count: { id: true },
      _sum: { amount: true },
      orderBy: { _count: { id: 'desc' } },
    }),
  ])

  const totalRevenue = Number(txnStats._sum.amount || 0)
  const totalTxns = txnStats._count.id
  const avgTxn = Number(txnStats._avg.amount || 0)
  const maxTxn = Number(txnStats._max.amount || 0)

  const maxDayAmount = Math.max(...summaries.map(s => Number(s.totalAmount)), 1)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Analytics</h1>
        <p className="text-[var(--muted-foreground)] text-sm mt-1">Last 30 days performance overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', value: formatCurrency(totalRevenue), icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Total Transactions', value: totalTxns.toLocaleString(), icon: BarChart3, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'Avg Transaction', value: formatCurrency(avgTxn), icon: Calendar, color: 'text-purple-500', bg: 'bg-purple-500/10' },
          { label: 'Highest Transaction', value: formatCurrency(maxTxn), icon: TrendingUp, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${kpi.bg}`}>
              <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
            </div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{kpi.value}</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">{kpi.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue Bar Chart (CSS-based, no external dependency for basic chart) */}
        <div className="xl:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="font-semibold text-[var(--foreground)] mb-4">Daily Revenue — Last 30 Days</h2>
          {summaries.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-[var(--muted-foreground)]">
              <BarChart3 className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-sm">No data yet</p>
            </div>
          ) : (
            <div className="flex items-end gap-1 h-40 w-full">
              {summaries.map((s) => {
                const height = Math.max((Number(s.totalAmount) / maxDayAmount) * 100, 2)
                return (
                  <div
                    key={s.id}
                    className="flex-1 group relative"
                    title={`${new Date(s.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: ${formatCurrency(Number(s.totalAmount))}`}
                  >
                    <div
                      className="w-full rounded-t-sm bg-emerald-500/70 hover:bg-emerald-500 transition-all"
                      style={{ height: `${height}%` }}
                    />
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 hidden group-hover:block bg-[var(--foreground)] text-[var(--background)] text-xs rounded px-2 py-1 whitespace-nowrap z-10">
                      {formatCurrency(Number(s.totalAmount))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* App Breakdown */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="font-semibold text-[var(--foreground)] mb-4">Payment Apps</h2>
          {appBreakdown.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-[var(--muted-foreground)]">
              <p className="text-sm">No data yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {appBreakdown.slice(0, 6).map((app) => {
                const pct = totalTxns > 0 ? Math.round((app._count.id / totalTxns) * 100) : 0
                return (
                  <div key={app.app || 'unknown'}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="font-medium text-[var(--foreground)]">{app.app || 'Unknown'}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[var(--muted-foreground)] text-xs">{app._count.id} txns</span>
                        <span className="text-emerald-500 font-medium text-xs">{pct}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-[var(--muted)] rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
