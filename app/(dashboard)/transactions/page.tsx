import { createClient, getUserWithTimeout } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { formatCurrency } from '@/lib/utils'
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
} from 'lucide-react'
import Badge, { statusVariant } from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'
import Pagination from '@/components/ui/Pagination'
import { DEMO_TRANSACTIONS } from '@/lib/db-fallback'

export const metadata = { title: 'Payments History' }

const APP_COLORS: Record<string, string> = {
  GPay:    '#34A853',
  PhonePe: '#5F259F',
  Paytm:   '#00BAF2',
  BHIM:    '#FF9900',
  SMS:     '#1E40AF',
  UPI:     '#64748B',
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; flagged?: string; q?: string; date?: string }>
}) {
  let transactions: any[] = DEMO_TRANSACTIONS
  let total = DEMO_TRANSACTIONS.length

  const params   = await searchParams
  const page     = parseInt(params.page || '1')
  const pageSize = 12
  const skip     = (page - 1) * pageSize

  try {
    const supabase = await createClient()
    const user = await getUserWithTimeout(supabase)

    let merchant = null
    if (user) {
      merchant = await prisma.merchant.findUnique({ where: { supabaseUserId: user.id } })
    }
    if (!merchant) {
      merchant = await prisma.merchant.findFirst({ where: { email: 'demo@payplus.in' } })
    }

    if (merchant) {
      const where = {
        merchantId: merchant.id,
        ...(params.status  && { status: params.status as any }),
        ...(params.flagged === 'true' && { isFlagged: true }),
        ...(params.q && {
          OR: [
            { senderName:  { contains: params.q, mode: 'insensitive' as const } },
            { senderUpiId: { contains: params.q, mode: 'insensitive' as const } },
            { upiRefId:    { contains: params.q, mode: 'insensitive' as const } },
          ],
        }),
      }

      const [dbTxns, dbCount] = await Promise.all([
        prisma.transaction.findMany({
          where,
          orderBy: { paidAt: 'desc' },
          skip,
          take: pageSize,
        }),
        prisma.transaction.count({ where }),
      ])

      if (dbTxns.length > 0) {
        transactions = dbTxns.map(t => ({
          id: t.id,
          amount: Number(t.amount),
          senderName: t.senderName,
          senderUpiId: t.senderUpiId,
          upiRefId: t.upiRefId || '',
          app: t.app,
          status: t.status,
          isFlagged: t.isFlagged,
          paidAt: t.paidAt.toISOString(),
          createdAt: t.createdAt.toISOString(),
        }))
        total = dbCount
      }
    }
  } catch (error) {
    console.warn('⚠️ Database query fallback active for Transactions page:', error)
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const isFiltered = !!(params.q || params.status || params.flagged || params.date)

  function buildHref(p: number) {
    const q = new URLSearchParams()
    if (params.q)                   q.set('q',       params.q)
    if (params.status)              q.set('status',  params.status)
    if (params.flagged === 'true')  q.set('flagged', 'true')
    if (params.date)                q.set('date',    params.date)
    q.set('page', String(p))
    return `?${q.toString()}`
  }

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Page Header */}
      <div>
        <h1 className="pp-h1" style={{ color: '#0F172A' }}>Payments</h1>
        <p className="pp-body" style={{ marginTop: 6, color: '#64748B' }}>
          View and verify all live incoming payments.
        </p>
      </div>

      {/* Filter toolbar */}
      <div className="pp-card-flat" style={{ padding: '24px', background: '#FFFFFF' }}>
        <form method="GET">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="pp-label" htmlFor="q">Search</label>
              <div className="relative" style={{ display: 'flex', alignItems: 'center' }}>
                <Search
                  size={16}
                  className="absolute left-3.5"
                  style={{ color: '#94A3B8', pointerEvents: 'none' }}
                />
                <input
                  id="q"
                  name="q"
                  defaultValue={params.q}
                  type="text"
                  placeholder="Payer name, UPI ID or Ref ID…"
                  className="pp-input"
                  style={{ paddingLeft: '2.5rem' }}
                  aria-label="Search"
                />
              </div>
            </div>

            <div>
              <label className="pp-label" htmlFor="status">Status</label>
              <div className="relative" style={{ display: 'flex', alignItems: 'center' }}>
                <select
                  id="status"
                  name="status"
                  defaultValue={params.status || ''}
                  className="pp-input"
                  style={{ appearance: 'none', WebkitAppearance: 'none', paddingRight: '2.5rem' }}
                  aria-label="Status filter"
                >
                  <option value="">All Payments</option>
                  <option value="SUCCESS">Success</option>
                  <option value="PENDING">Pending</option>
                  <option value="FAILED">Failed</option>
                  <option value="REVERSED">Reversed</option>
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3.5"
                  style={{ color: '#64748B', pointerEvents: 'none' }}
                />
              </div>
            </div>

            <div>
              <label className="pp-label" htmlFor="date">Date</label>
              <div className="relative" style={{ display: 'flex', alignItems: 'center' }}>
                <input
                  id="date"
                  name="date"
                  type="date"
                  defaultValue={params.date || ''}
                  className="pp-input"
                  aria-label="Date picker"
                />
              </div>
            </div>
          </div>

          <div
            className="flex items-center justify-between gap-3 mt-5 pt-5"
            style={{ borderTop: '1px solid #F1F5F9' }}
          >
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="pp-btn pp-btn-primary pp-btn-sm"
                aria-label="Apply filters"
              >
                <SlidersHorizontal size={14} />
                Apply Filters
              </button>
              <a
                href="/transactions"
                className="pp-btn pp-btn-secondary pp-btn-sm"
                aria-label="Reset filters"
              >
                <RotateCcw size={14} />
                Reset
              </a>
            </div>

            {isFiltered && (
              <span className="pp-sm" style={{ color: '#64748B', fontWeight: 500 }}>
                {total.toLocaleString()} found
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Grid/List Workspace */}
      {transactions.length === 0 ? (
        <EmptyState
          variant={isFiltered ? 'search' : 'default'}
          title={isFiltered ? 'No matching payments' : 'No Payments Detected'}
          description={
            isFiltered
              ? 'Try modifying your search query or selecting a different date.'
              : 'Your transactions will automatically sync here once live notification capture is enabled.'
          }
          action={
            isFiltered ? (
              <a href="/transactions" className="pp-btn pp-btn-secondary" aria-label="Clear filters">
                Clear Filters
              </a>
            ) : (
              <a href="/settings" className="pp-btn pp-btn-primary" aria-label="Configure devices">
                Configure Alert Devices
              </a>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {transactions.map(txn => {
              const themeColor = APP_COLORS[txn.app || ''] || '#64748B'
              return (
                <div
                  key={txn.id}
                  className="pp-card"
                  style={{
                    padding: '24px',
                    background: '#FFFFFF',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: '4px',
                      background: themeColor,
                    }}
                  />

                  <div className="flex items-start justify-between">
                    <div>
                      <p
                        className="pp-num"
                        style={{ color: '#10B981', fontWeight: 800, fontSize: '1.75rem' }}
                      >
                        +{formatCurrency(Number(txn.amount))}
                      </p>
                      <p className="pp-xs" style={{ marginTop: 4, textTransform: 'none' }}>
                        Paid at {new Date(txn.paidAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '4px 12px',
                        borderRadius: 99,
                        background: `${themeColor}12`,
                        color: themeColor,
                      }}
                    >
                      {txn.app || 'UPI'}
                    </span>
                  </div>

                  <div className="pp-divider" style={{ margin: '16px 0' }} />

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="pp-sm" style={{ color: '#94A3B8' }}>Payer</span>
                      <span className="pp-body font-semibold text-sm" style={{ color: '#0F172A' }}>
                        {txn.senderName || 'UPI Customer'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="pp-sm" style={{ color: '#94A3B8' }}>Ref ID</span>
                      <span className="pp-sm font-mono text-xs" style={{ color: '#64748B' }}>
                        {txn.upiRefId || '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="pp-sm" style={{ color: '#94A3B8' }}>Security</span>
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: txn.isFlagged ? '#EF4444' : '#10B981' }}
                      >
                        {txn.isFlagged ? (
                          <>
                            <ShieldAlert size={14} />
                            Flagged
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={14} />
                            Verified Safe
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="pp-sm" style={{ color: '#94A3B8' }}>Status</span>
                      <Badge variant={statusVariant(txn.status)} dot>
                        {txn.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {totalPages > 1 && (
            <div
              className="flex items-center justify-between pt-6"
              style={{ borderTop: '1px solid #E2E8F0' }}
            >
              <p className="pp-sm" style={{ color: '#64748B' }}>
                Showing <span className="font-semibold" style={{ color: '#0F172A' }}>{skip + 1}</span> to{' '}
                <span className="font-semibold" style={{ color: '#0F172A' }}>{Math.min(skip + pageSize, total)}</span> of{' '}
                <span className="font-semibold" style={{ color: '#0F172A' }}>{total.toLocaleString()}</span>
              </p>
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                buildHref={buildHref}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
