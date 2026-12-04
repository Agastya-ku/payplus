'use client'

import { useState } from 'react'
import { resolveFalsePositive } from '@/lib/actions/fraud.actions'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  AlertTriangle,
  CheckCircle,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Trash2,
  FileWarning,
  Activity,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts'

interface FlaggedTransaction {
  id: string
  amount: number
  senderName: string | null
  upiRefId: string | null
  app: string | null
  fraudScore: number
  fraudReason: string | null
  paidAt: string
}

interface FraudClientProps {
  flaggedTransactions: FlaggedTransaction[]
  merchantId: string
}

const SHIELD_COLORS = ['#10B981', '#FBBF24', '#F87171', '#EF4444']

export default function FraudClient({
  flaggedTransactions,
  merchantId,
}: FraudClientProps) {
  const [transactions, setTransactions] = useState<FlaggedTransaction[]>(flaggedTransactions)
  const [resolvingId, setResolvingId] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Compute metrics
  const activeCount = transactions.length
  const avgScore = activeCount > 0 
    ? Math.round(transactions.reduce((sum, t) => sum + t.fraudScore, 0) / activeCount) 
    : 0

  // Count threat types
  const reasonCounts: Record<string, number> = {
    'Replay/Duplicate': 0,
    'Fake Package': 0,
    'Velocity Abuse': 0,
    'Timing Error': 0,
    'Modified Format': 0,
  }

  transactions.forEach((tx) => {
    const reason = tx.fraudReason?.toLowerCase() || ''
    if (reason.includes('duplicate') || reason.includes('replay')) {
      reasonCounts['Replay/Duplicate']++
    }
    if (reason.includes('package') || reason.includes('unrecognized')) {
      reasonCounts['Fake Package']++
    }
    if (reason.includes('velocity') || reason.includes('frequency') || reason.includes('limit')) {
      reasonCounts['Velocity Abuse']++
    }
    if (reason.includes('time') || reason.includes('future') || reason.includes('stale')) {
      reasonCounts['Timing Error']++
    }
    if (reason.includes('format') || reason.includes('malformed')) {
      reasonCounts['Modified Format']++
    }
  })

  const distributionData = Object.entries(reasonCounts).map(([name, count]) => ({
    name,
    count,
  }))

  // Threat Timeline
  const hourlyCounts: Record<number, number> = {}
  transactions.forEach((tx) => {
    const hr = new Date(tx.paidAt).getHours()
    hourlyCounts[hr] = (hourlyCounts[hr] || 0) + 1
  })

  const timelineData = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i.toString().padStart(2, '0')}:00`,
    threats: hourlyCounts[i] || 0,
  }))

  // Resolve / Mark as False Positive
  const handleResolve = async (id: string) => {
    setResolvingId(id)
    setStatusMsg(null)

    const res = await resolveFalsePositive(id)
    setResolvingId(null)

    if (res.success) {
      setTransactions((prev) => prev.filter((tx) => tx.id !== id))
      setStatusMsg({ type: 'success', text: 'Transaction successfully whitelisted!' })
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'Failed to whitelist transaction.' })
    }
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Fraud Detection Center</h1>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold ${
              activeCount > 0 ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'
            }`}
          >
            {activeCount > 0 ? (
              <>
                <ShieldAlert className="w-4 h-4 text-red-500" />
                {activeCount} Active Threats
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Secure Status
              </>
            )}
          </span>
        </div>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Real-time payment forgery verification and transaction whitelist registry</p>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-lg flex items-start gap-3 border ${
            statusMsg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-red-500/10 border-red-500/20 text-red-500'
          }`}
        >
          <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span className="text-sm font-semibold">{statusMsg.text}</span>
        </div>
      )}

      {/* Flagged Red Warning Banner if any active threats exist */}
      {activeCount > 0 && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 animate-bounce" />
          <div>
            <h3 className="font-bold text-sm">Suspicious Activity Warning</h3>
            <p className="text-xs text-[var(--foreground)] mt-1">
              PayPulse has intercepted {activeCount} payments with high risk indicators. Check the reasons below before dispatching orders or services!
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-sm text-[var(--muted-foreground)] font-medium">Average Fraud Score</p>
          <p className={`text-3xl font-bold mt-1 ${avgScore >= 70 ? 'text-red-500' : avgScore >= 40 ? 'text-yellow-500' : 'text-emerald-500'}`}>
            {avgScore}%
          </p>
          <span className="text-[10px] text-[var(--muted-foreground)]">Average calculated risk of active alerts</span>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-sm text-[var(--muted-foreground)] font-medium">Replays & Duplicates</p>
          <p className="text-3xl font-bold text-[var(--foreground)] mt-1">
            {reasonCounts['Replay/Duplicate']}
          </p>
          <span className="text-[10px] text-[var(--muted-foreground)]">Exact reference/format copy vectors</span>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-sm text-[var(--muted-foreground)] font-medium">Velocity Violations</p>
          <p className="text-3xl font-bold text-[var(--foreground)] mt-1">
            {reasonCounts['Velocity Abuse']}
          </p>
          <span className="text-[10px] text-[var(--muted-foreground)]">High-frequency notifications hits</span>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Threat Timeline */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="font-semibold text-base text-[var(--foreground)] mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-red-500" />
            Threat Timeline (Today)
          </h2>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="colorThreat" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.2} />
                <XAxis dataKey="hour" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={10} tickLine={false} allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="threats" name="Alerts" stroke="#EF4444" strokeWidth={2} fillOpacity={1} fill="url(#colorThreat)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Reason Distribution */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="font-semibold text-base text-[var(--foreground)] mb-4 flex items-center gap-2">
            <FileWarning className="w-4 h-4 text-red-500" />
            Vulnerability Vector Share
          </h2>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distributionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.1} vertical={false} />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={10} tickLine={false} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#EF4444" radius={[4, 4, 0, 0]}>
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.count > 0 ? '#EF4444' : '#94A3B8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Ingestion Resolution Queue */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
        <h2 className="font-semibold text-base text-[var(--foreground)] mb-4">Ingestion Suspicious Review Queue</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs font-semibold text-[var(--muted-foreground)] uppercase">
                <th className="py-3 px-4">Payer</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">UPI Ref / App</th>
                <th className="py-3 px-4">Threat Score</th>
                <th className="py-3 px-4">Fraud Indicators</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-[var(--muted-foreground)]">
                    <ShieldCheck className="w-10 h-10 text-emerald-500/20 mx-auto mb-3" />
                    All payments verified. No active threats in queue.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-[var(--border)]/50 text-xs hover:bg-[var(--accent)] transition-all">
                    <td className="py-3 px-4 font-semibold text-[var(--foreground)]">{tx.senderName || 'Unknown Payer'}</td>
                    <td className="py-3 px-4 font-bold text-red-500">{formatCurrency(tx.amount)}</td>
                    <td className="py-3 px-4">
                      <p className="font-mono text-[10px] text-[var(--muted-foreground)]">{tx.upiRefId || '—'}</p>
                      <p className="text-[10px] text-[var(--foreground)] mt-0.5">{tx.app || 'Unverified'}</p>
                    </td>
                    <td className="py-3 px-4 font-bold text-red-500">
                      <span className="inline-flex px-2 py-0.5 rounded bg-red-500/10 text-red-500">
                        {tx.fraudScore}%
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-[240px] text-[10px] text-[var(--muted-foreground)] truncate" title={tx.fraudReason || ''}>
                      {tx.fraudReason || 'Suspicious Alert'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleResolve(tx.id)}
                        disabled={resolvingId === tx.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded bg-emerald-500 text-white hover:bg-emerald-600 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {resolvingId === tx.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          'Approve / Whitelist'
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
