'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency } from '@/lib/utils'
import {
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Wifi,
  WifiOff,
  Download,
  Share2,
  ArrowRight,
  Zap,
  Clock,
} from 'lucide-react'

/* ─── types ─────────────────────────────────────────── */
interface Txn {
  id: string
  amount: number
  senderName: string | null
  senderUpiId: string | null
  upiRefId: string
  app: string | null
  status: string
  isFlagged: boolean
  paidAt: string
  createdAt: string
  rawNotification: string | null
  storeId?: string | null
}

interface Props {
  initialTransactions: Txn[]
  initialSummaries: { date: string; totalAmount: number }[]
  initialStats: { revenue: number; count: number; highest: number; average: number }
  devices: { id: string; name: string; lastSeenAt: string | null; isActive: boolean }[]
  merchantId: string
  stores: { id: string; name: string }[]
  merchantName?: string
}

/* ─── app palette ────────────────────────────────────── */
const APP_COLOR: Record<string, string> = {
  GPay:    '#34A853',
  PhonePe: '#5F259F',
  Paytm:   '#00BAF2',
  BHIM:    '#FF9900',
  SMS:     '#1E40AF',
  UPI:     '#64748B',
}

/* ─── tiny helpers ───────────────────────────────────── */
function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1)  return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

/* ══════════════════════════════════════════════════════
   COMPONENT
══════════════════════════════════════════════════════ */
export default function DashboardClient({
  initialTransactions,
  devices,
  merchantId,
  merchantName,
}: Props) {
  const [txns, setTxns]     = useState<Txn[]>(initialTransactions)
  const [isLive, setIsLive] = useState(false)
  const supabase = createClient()

  /* today filter */
  const todayStr   = new Date().toDateString()
  const todayTxns  = txns.filter(t => new Date(t.paidAt).toDateString() === todayStr)
  const earnings   = todayTxns.reduce((s, t) => s + t.amount, 0)
  const payCount   = todayTxns.length
  const lastPay    = txns[0] ?? null
  const recent     = txns.slice(0, 10)
  const hasDevice  = devices.some(d => d.isActive)

  /* ── realtime ──────────────────────────────────────── */
  useEffect(() => {
    const ch = supabase
      .channel('dash-live')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'Transaction',
        filter: `merchant_id=eq.${merchantId}`,
      }, (payload: any) => {
        const t = payload.new
        setTxns(prev => [{
          id: t.id, amount: Number(t.amount),
          senderName: t.sender_name, senderUpiId: t.sender_upi_id,
          upiRefId: t.upi_ref_id, app: t.app,
          status: t.status, isFlagged: t.is_flagged,
          paidAt: t.paid_at, createdAt: t.created_at,
          rawNotification: t.raw_notification,
        }, ...prev].slice(0, 100))
      })
      .subscribe(s => setIsLive(s === 'SUBSCRIBED'))

    return () => { supabase.removeChannel(ch) }
  }, [merchantId])

  /* ── CSV export ────────────────────────────────────── */
  function downloadReport() {
    const rows = todayTxns.map(t => [
      fmtTime(t.paidAt),
      t.senderName || '—',
      formatCurrency(t.amount),
      t.app || 'UPI',
      t.status,
      t.isFlagged ? 'Flagged' : 'Clear',
    ])
    const csv = [
      ['Time', 'Payer', 'Amount', 'App', 'Status', 'Security'],
      ...rows,
    ].map(r => r.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `PayPulse_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  function shareWhatsApp() {
    const msg = encodeURIComponent(
      `PayPlus Daily Report 📊\n` +
      `Date: ${new Date().toLocaleDateString('en-IN')}\n` +
      `Earnings: ${formatCurrency(earnings)}\n` +
      `Payments: ${payCount}\n\n` +
      `Powered by PayPlus`
    )
    window.open(`https://wa.me/?text=${msg}`, '_blank')
  }

  /* ════════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════════ */
  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>

      {/* ── Greeting ──────────────────────────────────── */}
      <div style={{ marginBottom: 36 }}>
        <h1
          style={{
            fontSize: 32,
            fontWeight: 700,
            color: '#0F172A',
            letterSpacing: '-0.03em',
            lineHeight: 1.2,
          }}
          suppressHydrationWarning
        >
          {(() => {
            const hr = new Date().getHours()
            const greeting = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening'
            const firstName = merchantName ? merchantName.split(' ')[0] : 'Agastya'
            return `${greeting}, ${firstName} 👋`
          })()}
        </h1>
        <p
          style={{ fontSize: 15, color: '#64748B', marginTop: 6 }}
          suppressHydrationWarning
        >
          {new Date().toLocaleDateString('en-IN', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
          })}
        </p>
      </div>

      {/* ── Row 1: Earnings + Payments ─────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 20,
          marginBottom: 20,
        }}
        className="sm-grid-1"
      >
        {/* Today's Earnings */}
        <div style={cardStyle('#10B981')}>
          <p style={labelStyle}>Today's Earnings</p>
          <p
            style={{
              fontSize: 44,
              fontWeight: 800,
              color: '#0F172A',
              letterSpacing: '-0.04em',
              lineHeight: 1,
              marginTop: 12,
              marginBottom: 8,
            }}
          >
            {formatCurrency(earnings)}
          </p>
          <p style={{ fontSize: 14, color: '#64748B' }}>
            {payCount === 0
              ? 'No payments yet today'
              : `from ${payCount} payment${payCount > 1 ? 's' : ''}`}
          </p>
        </div>

        {/* Today's Payments */}
        <div style={cardStyle('#3B82F6')}>
          <p style={labelStyle}>Today's Payments</p>
          <p
            style={{
              fontSize: 72,
              fontWeight: 800,
              color: '#0F172A',
              letterSpacing: '-0.05em',
              lineHeight: 1,
              marginTop: 12,
              marginBottom: 8,
            }}
          >
            {payCount}
          </p>
          <p style={{ fontSize: 14, color: '#64748B' }}>
            {payCount === 0 ? 'Waiting for first payment' : 'transactions received'}
          </p>
        </div>
      </div>

      {/* ── Row 2: Last Payment + Status ───────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 20,
          marginBottom: 20,
        }}
        className="sm-grid-1"
      >
        {/* Last Payment */}
        <div style={plainCard}>
          <p style={labelStyle}>Last Payment</p>
          {lastPay ? (
            <div style={{ marginTop: 12 }}>
              <p
                style={{
                  fontSize: 36,
                  fontWeight: 800,
                  color: '#10B981',
                  letterSpacing: '-0.03em',
                  lineHeight: 1,
                  marginBottom: 14,
                }}
              >
                +{formatCurrency(lastPay.amount)}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {/* Time */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock
                    style={{ width: 15, height: 15, color: '#94A3B8', flexShrink: 0 }}
                  />
                  <span style={{ fontSize: 14, color: '#64748B' }}>
                    {fmtTime(lastPay.paidAt)} · {timeAgo(lastPay.paidAt)}
                  </span>
                </div>

                {/* App */}
                {lastPay.app && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 13,
                        fontWeight: 600,
                        padding: '3px 10px',
                        borderRadius: 99,
                        background: `${APP_COLOR[lastPay.app] || '#64748B'}15`,
                        color: APP_COLOR[lastPay.app] || '#64748B',
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: APP_COLOR[lastPay.app] || '#64748B',
                          flexShrink: 0,
                        }}
                      />
                      {lastPay.app}
                    </span>
                  </div>
                )}

                {/* Verified */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {lastPay.isFlagged ? (
                    <>
                      <ShieldAlert style={{ width: 15, height: 15, color: '#EF4444' }} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#EF4444' }}>
                        Flagged
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck style={{ width: 15, height: 15, color: '#10B981' }} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#10B981' }}>
                        Verified
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p style={{ fontSize: 15, color: '#94A3B8', marginTop: 16 }}>
              No payments received yet.
            </p>
          )}
        </div>

        {/* PayPlus Status */}
        <div style={plainCard}>
          <p style={labelStyle}>PayPlus Status</p>
          <div style={{ marginTop: 16 }}>
            {/* Main status */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginBottom: 20,
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: isLive ? '#10B981' : '#F59E0B',
                  flexShrink: 0,
                  boxShadow: isLive
                    ? '0 0 0 4px rgba(16,185,129,.2)'
                    : '0 0 0 4px rgba(245,158,11,.2)',
                  animation: isLive ? 'pulse-dot 2s ease infinite' : 'none',
                }}
              />
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: '#0F172A',
                }}
              >
                {isLive ? 'Running' : 'Connecting…'}
              </span>
            </div>

            {/* Detail rows */}
            {[
              {
                label: 'Payment detection',
                ok: hasDevice,
                note: hasDevice ? 'Device active' : 'No device',
              },
              {
                label: 'Live updates',
                ok: isLive,
                note: isLive ? 'Connected' : 'Offline',
              },
              {
                label: 'Fraud shield',
                ok: true,
                note: 'Protected',
              },
            ].map(row => (
              <div
                key={row.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 10,
                  paddingBottom: 10,
                  borderTop: '1px solid #F1F5F9',
                }}
              >
                <span style={{ fontSize: 14, color: '#64748B' }}>{row.label}</span>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: row.ok ? '#10B981' : '#F59E0B',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <CheckCircle2 style={{ width: 13, height: 13 }} />
                  {row.note}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Recent Payments ────────────────────────────── */}
      <div style={{ ...plainCard, padding: 0, marginBottom: 20, overflow: 'hidden' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderBottom: '1px solid #F1F5F9',
          }}
        >
          <p style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
            Recent Payments
          </p>
          {recent.length > 0 && (
            <a
              href="/transactions"
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#10B981',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              View all
              <ArrowRight style={{ width: 13, height: 13 }} />
            </a>
          )}
        </div>

        {/* Payment rows */}
        {recent.length === 0 ? (
          <div
            style={{
              padding: '48px 24px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 16,
                background: 'rgba(16,185,129,.08)',
                border: '1.5px solid rgba(16,185,129,.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <Zap style={{ width: 22, height: 22, color: '#10B981' }} />
            </div>
            <p style={{ fontSize: 16, fontWeight: 600, color: '#0F172A', marginBottom: 6 }}>
              No Transactions Yet
            </p>
            <p style={{ fontSize: 14, color: '#64748B', maxWidth: 280, margin: '0 auto 20px' }}>
              Your UPI payments will appear here automatically once PayPlus detects them.
            </p>
            <a
              href="/settings#devices"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                height: 40,
                padding: '0 18px',
                borderRadius: 10,
                background: '#10B981',
                color: '#fff',
                fontSize: 14,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <Zap style={{ width: 14, height: 14 }} />
              Set up a Device
            </a>
          </div>
        ) : (
          <div>
            {recent.map((txn, i) => (
              <div
                key={txn.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: '14px 24px',
                  borderBottom: i < recent.length - 1 ? '1px solid #F8FAFC' : 'none',
                  transition: 'background .12s ease',
                }}
                onMouseEnter={e =>
                  ((e.currentTarget as HTMLElement).style.background = '#FAFBFF')
                }
                onMouseLeave={e =>
                  ((e.currentTarget as HTMLElement).style.background = 'transparent')
                }
              >
                {/* App icon bubble */}
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: `${APP_COLOR[txn.app || ''] || '#64748B'}12`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: APP_COLOR[txn.app || ''] || '#64748B',
                      letterSpacing: '-.02em',
                    }}
                  >
                    {(txn.app || 'UPI').slice(0, 2).toUpperCase()}
                  </span>
                </div>

                {/* Payer + app */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: '#0F172A',
                      marginBottom: 2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {txn.senderName || 'UPI Payment'}
                  </p>
                  <p style={{ fontSize: 12, color: '#94A3B8' }}>
                    {txn.app || 'UPI'} · {timeAgo(txn.paidAt)}
                  </p>
                </div>

                {/* Verified */}
                <div style={{ flexShrink: 0 }}>
                  {txn.isFlagged ? (
                    <ShieldAlert style={{ width: 15, height: 15, color: '#EF4444' }} />
                  ) : (
                    <ShieldCheck style={{ width: 15, height: 15, color: '#10B981' }} />
                  )}
                </div>

                {/* Amount */}
                <p
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: '#10B981',
                    flexShrink: 0,
                    minWidth: 80,
                    textAlign: 'right',
                  }}
                >
                  +{formatCurrency(txn.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Today's Report ─────────────────────────────── */}
      <div style={plainCard}>
        <p style={labelStyle}>Today's Report</p>
        <p style={{ fontSize: 14, color: '#64748B', marginTop: 4, marginBottom: 20 }}>
          Download or share a summary of today's transactions
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            onClick={downloadReport}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              height: 44,
              padding: '0 22px',
              borderRadius: 12,
              background: '#10B981',
              color: '#fff',
              fontSize: 15,
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              transition: 'all .15s ease',
              fontFamily: 'inherit',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = '#059669'
              ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'
              ;(e.currentTarget as HTMLElement).style.boxShadow = '0 4px 12px rgba(16,185,129,.3)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = '#10B981'
              ;(e.currentTarget as HTMLElement).style.transform = 'translateY(0)'
              ;(e.currentTarget as HTMLElement).style.boxShadow = 'none'
            }}
            disabled={todayTxns.length === 0}
            aria-label="Download today's report as CSV"
          >
            <Download style={{ width: 17, height: 17 }} />
            Download CSV
          </button>

          <button
            onClick={shareWhatsApp}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              height: 44,
              padding: '0 22px',
              borderRadius: 12,
              background: '#FFFFFF',
              color: '#0F172A',
              fontSize: 15,
              fontWeight: 600,
              border: '1.5px solid #E5E7EB',
              cursor: 'pointer',
              transition: 'all .15s ease',
              fontFamily: 'inherit',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.borderColor = '#25D366'
              ;(e.currentTarget as HTMLElement).style.color = '#25D366'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.borderColor = '#E5E7EB'
              ;(e.currentTarget as HTMLElement).style.color = '#0F172A'
            }}
            aria-label="Share report on WhatsApp"
          >
            <Share2 style={{ width: 17, height: 17 }} />
            Share on WhatsApp
          </button>
        </div>

        {todayTxns.length === 0 && (
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 12 }}>
            No payments today yet — report will be available once you receive a payment.
          </p>
        )}
      </div>

      {/* Responsive grid helper */}
      <style>{`
        @media (max-width: 600px) {
          .sm-grid-1 { grid-template-columns: 1fr !important; }
        }
        @keyframes pulse-dot {
          0%, 100% { box-shadow: 0 0 0 4px rgba(16,185,129,.2); }
          50%       { box-shadow: 0 0 0 8px rgba(16,185,129,.1); }
        }
      `}</style>
    </div>
  )
}

/* ─── card styles (shared) ───────────────────────────── */
function cardStyle(accent: string): React.CSSProperties {
  return {
    background: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: 20,
    padding: '28px 28px 24px',
    boxShadow: '0 1px 4px rgba(0,0,0,.05)',
    borderTop: `3px solid ${accent}`,
    transition: 'box-shadow .2s ease, transform .18s ease',
  }
}

const plainCard: React.CSSProperties = {
  background: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: 20,
  padding: '24px 28px',
  boxShadow: '0 1px 4px rgba(0,0,0,.05)',
}

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '.1em',
  color: '#94A3B8',
}
