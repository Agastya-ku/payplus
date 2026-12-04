'use client'

import { useState } from 'react'
import { resolveTicketAction } from '@/lib/actions/admin.actions'
import { formatCurrency } from '@/lib/utils'
import {
  Users,
  CreditCard,
  MessageSquare,
  Activity,
  ToggleLeft,
  ToggleRight,
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  Clock,
  Loader2,
} from 'lucide-react'

interface Ticket {
  id: string
  subject: string
  description: string
  priority: string
  status: string
  createdAt: string
  merchantName: string
  merchantEmail: string
}

interface AuditLog {
  id: string
  action: string
  description: string | null
  createdAt: string
  merchantName: string
}

interface AdminClientProps {
  stats: {
    totalMerchants: number
    totalTransactions: number
    mrr: number
    openTickets: number
  }
  tickets: Ticket[]
  auditLogs: AuditLog[]
  adminSupabaseId: string
}

export default function AdminClient({
  stats,
  tickets,
  auditLogs,
  adminSupabaseId,
}: AdminClientProps) {
  const [ticketList, setTicketList] = useState<Ticket[]>(tickets)
  const [resolvingId, setResolvingId] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Feature flag toggle simulation
  const [flags, setFlags] = useState({
    strictFraudCheck: true,
    whatsappDailyCron: true,
    realTimeFallbackPolling: true,
    smsIngestionParser: false,
  })

  const toggleFlag = (flagName: keyof typeof flags) => {
    setFlags((prev) => ({
      ...prev,
      [flagName]: !prev[flagName],
    }))
  }

  const handleResolveTicket = async (id: string) => {
    setResolvingId(id)
    setStatusMsg(null)

    const res = await resolveTicketAction(adminSupabaseId, id)
    setResolvingId(null)

    if (res.success) {
      setTicketList((prev) => prev.filter((t) => t.id !== id))
      setStatusMsg({ type: 'success', text: 'Support ticket successfully marked as resolved.' })
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'Failed to resolve support ticket.' })
    }
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">System Administration</h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-500">
            <ShieldCheck className="w-3.5 h-3.5" /> Platform Admin Mode
          </span>
        </div>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Monitor platform metrics, manage active helpdesk tickets, edit feature configurations, and review system audits
        </p>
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

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Merchants', value: stats.totalMerchants.toLocaleString(), icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'Platform Volume', value: stats.totalTransactions.toLocaleString(), icon: Activity, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Estimated MRR', value: formatCurrency(stats.mrr), icon: CreditCard, color: 'text-purple-500', bg: 'bg-purple-500/10' },
          { label: 'Open Tickets', value: stats.openTickets.toString(), icon: MessageSquare, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 transition-all hover:shadow-md">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3.5 ${card.bg}`}>
              <card.icon className={`w-5 h-5 ${card.color}`} />
            </div>
            <p className="text-sm text-[var(--muted-foreground)] font-medium">{card.label}</p>
            <p className="text-2xl font-bold text-[var(--foreground)] mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Feature Flags Configuration & Helpdesk */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Feature Flags Panel */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="font-semibold text-base text-[var(--foreground)] mb-4">Feature Toggles Config</h2>
          <div className="space-y-4">
            {[
              { key: 'strictFraudCheck', label: 'Strict Ingestion Fraud Checks', desc: 'Enforce real-time anomaly detection rules' },
              { key: 'whatsappDailyCron', label: 'WhatsApp Reports Sync', desc: 'Dispatch daily night summary reports via Meta' },
              { key: 'realTimeFallbackPolling', label: 'Realtime Hybrid Polling', desc: 'Provide polling fallbacks if socket replica drops' },
              { key: 'smsIngestionParser', label: 'Bank SMS Processing', desc: 'Allow parse actions for transaction messages' },
            ].map((flag) => {
              const isActive = flags[flag.key as keyof typeof flags]
              return (
                <div key={flag.key} className="flex items-center justify-between p-3 rounded-lg bg-[var(--background)]">
                  <div>
                    <p className="text-xs font-semibold text-[var(--foreground)]">{flag.label}</p>
                    <p className="text-[9px] text-[var(--muted-foreground)] mt-0.5">{flag.desc}</p>
                  </div>
                  <button
                    onClick={() => toggleFlag(flag.key as any)}
                    className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                  >
                    {isActive ? (
                      <ToggleRight className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <ToggleLeft className="w-5 h-5" />
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* Support Helpdesk tickets list */}
        <div className="lg:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="font-semibold text-base text-[var(--foreground)] mb-4 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-yellow-500" />
            Support Helpdesk Queue
          </h2>
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {ticketList.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--muted-foreground)]">
                <CheckCircle className="w-8 h-8 text-emerald-500/20 mx-auto mb-2" />
                All support cases closed. Helpdesk is empty.
              </div>
            ) : (
              ticketList.map((ticket) => (
                <div key={ticket.id} className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                        ticket.priority === 'HIGH' ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-500'
                      }`}>
                        {ticket.priority} Priority
                      </span>
                      <h4 className="text-xs font-bold text-[var(--foreground)] truncate">{ticket.subject}</h4>
                    </div>
                    <p className="text-[10px] text-[var(--muted-foreground)] leading-relaxed italic">
                      "{ticket.description}"
                    </p>
                    <p className="text-[9px] text-[var(--muted-foreground)]">
                      Opened by: <span className="font-semibold text-[var(--foreground)]">{ticket.merchantName}</span> ({ticket.merchantEmail})
                    </p>
                  </div>
                  <button
                    onClick={() => handleResolveTicket(ticket.id)}
                    disabled={resolvingId === ticket.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded bg-emerald-500 text-white hover:bg-emerald-600 transition-all cursor-pointer"
                  >
                    {resolvingId === ticket.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Resolve'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* System Audit & Activity Logs */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
        <h2 className="font-semibold text-base text-[var(--foreground)] mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-purple-500" />
          Audit Trail System logs
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs font-semibold text-[var(--muted-foreground)] uppercase">
                <th className="py-2.5 px-3">Log ID</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Merchant</th>
                <th className="py-2.5 px-3">Operation / Action</th>
                <th className="py-2.5 px-3">Description</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[var(--muted-foreground)]">
                    No activity logs recorded.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="border-b border-[var(--border)]/30 text-xs hover:bg-[var(--accent)] transition-all">
                    <td className="py-2.5 px-3 font-mono text-[10px] text-[var(--muted-foreground)]">{log.id}</td>
                    <td className="py-2.5 px-3 text-[var(--muted-foreground)]">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[var(--foreground)]">{log.merchantName}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-500 font-mono">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[var(--muted-foreground)] leading-relaxed">{log.description || '—'}</td>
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
