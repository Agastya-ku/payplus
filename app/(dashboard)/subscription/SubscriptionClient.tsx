'use client'

import { useState } from 'react'
import { checkoutSubscriptionAction, startTrialAction } from '@/lib/actions/subscription.actions'
import { formatCurrency } from '@/lib/utils'
import {
  CreditCard,
  CheckCircle,
  HelpCircle,
  HelpCircle as QuestionIcon,
  Download,
  Share2,
  ChevronDown,
  MessageSquare,
  Mail,
  BookOpen,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Check,
} from 'lucide-react'
import Badge from '@/components/ui/Badge'

interface Invoice {
  id: string
  invoiceNumber: string
  amount: number
  gstAmount: number
  plan: string
  status: string
  billingDate: string
}

interface SubscriptionClientProps {
  subscription: {
    plan: string
    status: string
    transactionLimit: number
    deviceLimit: number
    currentPeriodEnd: string | null
  } | null
  invoices: Invoice[]
  currentTxCount: number
  currentDevicesCount: number
  currentStoresCount: number
  currentReportsCount: number
  merchantId: string
}

export default function SubscriptionClient({
  subscription,
  invoices,
  currentTxCount,
  currentDevicesCount,
  currentStoresCount,
  currentReportsCount,
  merchantId,
}: SubscriptionClientProps) {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Accordion active index
  const [faqOpen, setFaqOpen] = useState<Record<number, boolean>>({})

  // Pagination for Invoice Table
  const [invoicePage, setInvoicePage] = useState(1)
  const invoicesPerPage = 5
  const totalPages = Math.ceil(invoices.length / invoicesPerPage)
  const activeInvoices = invoices.slice((invoicePage - 1) * invoicesPerPage, invoicePage * invoicesPerPage)

  const activePlan = subscription?.plan || 'FREE'
  const activeStatus = subscription?.status || 'ACTIVE'

  const handleUpgrade = async (plan: 'STARTER' | 'PROFESSIONAL') => {
    setLoadingPlan(plan)
    setMsg(null)

    const res = await checkoutSubscriptionAction(merchantId, plan)
    setLoadingPlan(null)

    if (res.success) {
      setMsg({ type: 'success', text: `Successfully switched to the ${plan} plan!` })
      window.location.reload()
    } else {
      setMsg({ type: 'error', text: res.error || 'Activation failed.' })
    }
  }

  const printInvoice = (inv: Invoice) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const baseAmount = Number(inv.amount) - Number(inv.gstAmount)
    const formattedDate = new Date(inv.billingDate).toLocaleDateString('en-IN')

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - ${inv.invoiceNumber}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #333; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #eee; padding-bottom: 20px; }
            .details { margin: 30px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
            .table { width: 100%; border-collapse: collapse; margin-top: 30px; }
            .table th, .table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            .table th { background: #f9f9f9; }
            .total { text-align: right; margin-top: 30px; font-size: 1.2em; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h2>PAYPULSE bill</h2>
              <p>Invoice #: ${inv.invoiceNumber}</p>
            </div>
            <div style="text-align: right;">
              <p>Date: ${formattedDate}</p>
            </div>
          </div>
          <div class="details">
            <div>
              <h3>From</h3>
              <p>PayPulse Premium Payments</p>
              <p>New Delhi, India</p>
            </div>
            <div>
              <h3>To</h3>
              <p>Merchant ID: ${merchantId}</p>
            </div>
          </div>
          <table class="table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Plan</th>
                <th>Amount (INR)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>PayPulse Subscription Plan Renewal</td>
                <td>${inv.plan}</td>
                <td>₹${baseAmount.toFixed(2)}</td>
              </tr>
              <tr>
                <td>GST (18%)</td>
                <td>—</td>
                <td>₹${Number(inv.gstAmount).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          <div class="total">
            Total Paid: ₹${Number(inv.amount).toFixed(2)}
          </div>
        </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.print()
  }

  const toggleFaq = (index: number) => {
    setFaqOpen(prev => ({ ...prev, [index]: !prev[index] }))
  }

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Page Header */}
      <div>
        <h1 className="pp-h1" style={{ color: '#111827' }}>Billing & Subscription</h1>
        <p className="pp-body" style={{ marginTop: 6, color: '#64748B' }}>
          Select pricing plans, inspect limits, and manage your invoices.
        </p>
      </div>

      {msg && (
        <div
          style={{
            padding: '14px 20px',
            borderRadius: 12,
            background: msg.type === 'success' ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
            border: `1px solid ${msg.type === 'success' ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)'}`,
            color: msg.type === 'success' ? '#10B981' : '#EF4444',
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {msg.text}
        </div>
      )}

      {/* ── Section 1: Current Plan ───────────────────── */}
      <div
        className="pp-card-flat"
        style={{
          padding: '32px',
          background: '#FFFFFF',
          borderLeft: '4px solid #10B981',
        }}
      >
        <p className="pp-xs" style={{ marginBottom: 8 }}>Current Plan</p>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <span style={{ fontSize: 32, fontWeight: 800, color: '#111827', letterSpacing: '-0.02em' }}>
                {activePlan === 'PROFESSIONAL' ? 'Professional' : activePlan === 'STARTER' ? 'Starter' : 'Free Trial'}
              </span>
              <Badge variant="success" dot>Active</Badge>
            </div>
            <p className="pp-body" style={{ color: '#64748B' }}>
              Price: <span className="font-semibold text-gray-900">{activePlan === 'PROFESSIONAL' ? '₹999/month' : activePlan === 'STARTER' ? '₹499/month' : '₹0/month'}</span>
            </p>

            <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap' }}>
              <div>
                <span className="pp-xs" style={{ fontSize: 11 }}>Next Billing Date</span>
                <p className="pp-body font-semibold text-sm" style={{ color: '#111827', marginTop: 2 }} suppressHydrationWarning>
                  {subscription?.currentPeriodEnd
                    ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
                    : '29 July 2026'}
                </p>
              </div>
              <div>
                <span className="pp-xs" style={{ fontSize: 11 }}>Renewal</span>
                <p className="pp-body font-semibold text-sm" style={{ color: '#10B981', marginTop: 2 }}>
                  Auto Renewal Enabled
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={() => handleUpgrade('PROFESSIONAL')}
              className="pp-btn pp-btn-primary"
              disabled={activePlan === 'PROFESSIONAL' || !!loadingPlan}
              aria-label="Upgrade current subscription"
            >
              Upgrade Plan
            </button>
            <button
              onClick={handleDownloadAllReports}
              className="pp-btn pp-btn-secondary"
              aria-label="Manage Billing details"
            >
              Manage Billing
            </button>
          </div>
        </div>
      </div>

      {/* ── Section 2: Usage Overview ─────────────────── */}
      <div>
        <h2 className="pp-h2" style={{ color: '#111827', marginBottom: 20 }}>Usage Overview</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Transactions */}
          <div className="pp-card-flat" style={{ padding: '20px', background: '#FFFFFF' }}>
            <span className="pp-xs">Transactions Used</span>
            <p className="pp-num" style={{ fontSize: '1.75rem', marginTop: 8, marginBottom: 4 }}>
              {currentTxCount.toLocaleString()}
            </p>
            <p className="pp-sm" style={{ color: '#64748B', marginBottom: 12 }}>
              of {activePlan === 'PROFESSIONAL' ? 'Unlimited' : activePlan === 'STARTER' ? '50,000' : '1,000'}
            </p>
            <div style={{ width: '100%', height: 6, background: '#F1F5F9', borderRadius: 99, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  background: '#10B981',
                  width: `${Math.min(100, (currentTxCount / (activePlan === 'PROFESSIONAL' ? 100000 : activePlan === 'STARTER' ? 50000 : 1000)) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Card 2: Devices */}
          <div className="pp-card-flat" style={{ padding: '20px', background: '#FFFFFF' }}>
            <span className="pp-xs">UPI Devices Connected</span>
            <p className="pp-num" style={{ fontSize: '1.75rem', marginTop: 8, marginBottom: 4 }}>
              {currentDevicesCount}
            </p>
            <p className="pp-sm" style={{ color: '#64748B', marginBottom: 12 }}>
              of {activePlan === 'PROFESSIONAL' ? '15 Devices' : activePlan === 'STARTER' ? '5 Devices' : '1 Device'}
            </p>
            <div style={{ width: '100%', height: 6, background: '#F1F5F9', borderRadius: 99, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  background: '#3B82F6',
                  width: `${Math.min(100, (currentDevicesCount / (activePlan === 'PROFESSIONAL' ? 15 : activePlan === 'STARTER' ? 5 : 1)) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Card 3: Stores */}
          <div className="pp-card-flat" style={{ padding: '20px', background: '#FFFFFF' }}>
            <span className="pp-xs">Stores Connected</span>
            <p className="pp-num" style={{ fontSize: '1.75rem', marginTop: 8, marginBottom: 4 }}>
              {currentStoresCount}
            </p>
            <p className="pp-sm" style={{ color: '#64748B', marginBottom: 12 }}>
              of {activePlan === 'PROFESSIONAL' ? '5 Stores' : activePlan === 'STARTER' ? '2 Stores' : '1 Store'}
            </p>
            <div style={{ width: '100%', height: 6, background: '#F1F5F9', borderRadius: 99, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  background: '#F59E0B',
                  width: `${Math.min(100, (currentStoresCount / (activePlan === 'PROFESSIONAL' ? 5 : activePlan === 'STARTER' ? 2 : 1)) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Card 4: Reports */}
          <div className="pp-card-flat" style={{ padding: '20px', background: '#FFFFFF' }}>
            <span className="pp-xs">Reports Generated</span>
            <p className="pp-num" style={{ fontSize: '1.75rem', marginTop: 8, marginBottom: 4 }}>
              {currentReportsCount}
            </p>
            <p className="pp-sm" style={{ color: '#64748B', marginBottom: 12 }}>
              Active logs captured
            </p>
            <div style={{ width: '100%', height: 6, background: '#F1F5F9', borderRadius: 99, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  background: '#8B5CF6',
                  width: '65%',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 3: Choose Your Plan ───────────────── */}
      <div>
        <h2 className="pp-h2" style={{ color: '#111827', marginBottom: 20 }}>Choose Your Plan</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Plan 1: Free */}
          <div
            className="pp-card-flat"
            style={{
              padding: '32px',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <span className="pp-xs">Free Plan</span>
              <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 8, marginBottom: 8 }}>
                <span style={{ fontSize: '2.5rem', fontWeight: 800, color: '#111827' }}>₹0</span>
                <span className="pp-body" style={{ color: '#64748B', marginLeft: 4 }}>/month</span>
              </div>
              <p className="pp-sm" style={{ color: '#64748B', marginBottom: 24 }}>
                Best for newly launched shops getting started.
              </p>

              <div className="pp-divider" style={{ marginBottom: 24 }} />

              <ul className="space-y-3" style={{ marginBottom: 32 }}>
                {[
                  '1,000 Free Monthly Transactions',
                  '1 Connected UPI Device',
                  '1 Connected Branch/Store',
                  'Basic Reports Delivery',
                  'Email & chat support',
                ].map(f => (
                  <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#64748B' }}>
                    <Check size={16} style={{ color: '#10B981', flexShrink: 0 }} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <button
              className="pp-btn pp-btn-secondary"
              style={{ width: '100%' }}
              disabled={activePlan === 'FREE'}
              aria-label="Select Free Plan"
            >
              {activePlan === 'FREE' ? 'Current Plan' : 'Downgrade to Free'}
            </button>
          </div>

          {/* Plan 2: Starter */}
          <div
            className="pp-card-flat"
            style={{
              padding: '32px',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <span className="pp-xs">Starter Plan</span>
              <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 8, marginBottom: 8 }}>
                <span style={{ fontSize: '2.5rem', fontWeight: 800, color: '#111827' }}>₹499</span>
                <span className="pp-body" style={{ color: '#64748B', marginLeft: 4 }}>/month</span>
              </div>
              <p className="pp-sm" style={{ color: '#64748B', marginBottom: 24 }}>
                Best for growing single outlets and stores.
              </p>

              <div className="pp-divider" style={{ marginBottom: 24 }} />

              <ul className="space-y-3" style={{ marginBottom: 32 }}>
                {[
                  '50,000 Monthly Transactions',
                  '5 Connected UPI Devices',
                  '2 Connected Branches/Stores',
                  'Voice broadcasting alerts',
                  'WhatsApp reports delivery',
                  'Priority support response',
                ].map(f => (
                  <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#64748B' }}>
                    <Check size={16} style={{ color: '#10B981', flexShrink: 0 }} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => handleUpgrade('STARTER')}
              className={`pp-btn ${activePlan === 'STARTER' ? 'pp-btn-secondary' : 'pp-btn-primary'}`}
              style={{ width: '100%' }}
              disabled={activePlan === 'STARTER' || !!loadingPlan}
              aria-label="Select Starter Plan"
            >
              {activePlan === 'STARTER' ? 'Current Plan' : 'Select Starter'}
            </button>
          </div>

          {/* Plan 3: Professional (Highlighted) */}
          <div
            className="pp-card-flat"
            style={{
              padding: '36px 32px 32px',
              background: '#FFFFFF',
              border: '2px solid #10B981',
              position: 'relative',
              transform: 'scale(1.02)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: -12,
                left: '50%',
                transform: 'translateX(-50%)',
                background: '#10B981',
                color: '#fff',
                fontSize: 10,
                fontWeight: 700,
                padding: '4px 12px',
                borderRadius: 99,
                letterSpacing: '.05em',
                textTransform: 'uppercase',
              }}
            >
              Most Popular
            </span>

            <div>
              <span className="pp-xs" style={{ color: '#10B981', fontWeight: 800 }}>Professional Plan</span>
              <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 8, marginBottom: 8 }}>
                <span style={{ fontSize: '2.75rem', fontWeight: 800, color: '#111827' }}>₹999</span>
                <span className="pp-body" style={{ color: '#64748B', marginLeft: 4 }}>/month</span>
              </div>
              <p className="pp-sm" style={{ color: '#64748B', marginBottom: 24 }}>
                Best for multi-store chains and large retailers.
              </p>

              <div className="pp-divider" style={{ marginBottom: 24 }} />

              <ul className="space-y-3" style={{ marginBottom: 32 }}>
                {[
                  'Unlimited Transactions Included',
                  '15 Connected UPI Devices',
                  '5 Connected Outlets/Stores',
                  'Voice broadcasting alerts',
                  'Dedicated tax report package',
                  '24/7 Phone & WhatsApp support',
                ].map(f => (
                  <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#111827', fontWeight: 500 }}>
                    <Check size={16} style={{ color: '#10B981', flexShrink: 0 }} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => handleUpgrade('PROFESSIONAL')}
              className="pp-btn pp-btn-primary"
              style={{ width: '100%', background: '#10B981' }}
              disabled={activePlan === 'PROFESSIONAL' || !!loadingPlan}
              aria-label="Select Professional Plan"
            >
              {activePlan === 'PROFESSIONAL' ? 'Current Plan' : 'Select Professional'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Section 4: Billing History ────────────────── */}
      <div>
        <h2 className="pp-h2" style={{ color: '#111827', marginBottom: 20 }}>Billing History</h2>
        <div className="pp-card-flat" style={{ background: '#FFFFFF', overflow: 'hidden' }}>
          {invoices.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: 'rgba(16,185,129,.08)',
                  border: '1.5px solid rgba(16,185,129,.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                }}
              >
                <CreditCard style={{ width: 24, height: 24, color: '#10B981' }} />
              </div>
              <p className="pp-body font-semibold text-base" style={{ color: '#111827', marginBottom: 4 }}>No invoices yet</p>
              <p className="pp-sm" style={{ color: '#64748B' }}>Your payment receipts will appear here once billing cycles activate.</p>
            </div>
          ) : (
            <div>
              <div className="overflow-x-auto">
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E5E7EB' }}>
                      <th style={{ padding: '14px 24px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#94A3B8', textAlign: 'left' }}>Invoice Number</th>
                      <th style={{ padding: '14px 24px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#94A3B8', textAlign: 'left' }}>Date</th>
                      <th style={{ padding: '14px 24px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#94A3B8', textAlign: 'left' }}>Plan</th>
                      <th style={{ padding: '14px 24px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#94A3B8', textAlign: 'left' }}>Amount</th>
                      <th style={{ padding: '14px 24px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#94A3B8', textAlign: 'left' }}>Status</th>
                      <th style={{ padding: '14px 24px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#94A3B8', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeInvoices.map(inv => (
                      <tr key={inv.id} style={{ borderBottom: '1px solid #E5E7EB', transition: 'background .1s' }} className="hover:bg-slate-50">
                        <td style={{ padding: '16px 24px', fontSize: 14, fontWeight: 600, color: '#111827' }}>{inv.invoiceNumber}</td>
                        <td style={{ padding: '16px 24px', fontSize: 14, color: '#64748B' }} suppressHydrationWarning>
                          {new Date(inv.billingDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td style={{ padding: '16px 24px', fontSize: 14, color: '#111827' }}>
                          <Badge variant="neutral">{inv.plan}</Badge>
                        </td>
                        <td style={{ padding: '16px 24px', fontSize: 14, fontWeight: 700, color: '#111827' }}>
                          {formatCurrency(inv.amount)}
                        </td>
                        <td style={{ padding: '16px 24px' }}>
                          <Badge variant="success" dot>{inv.status}</Badge>
                        </td>
                        <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                          <button
                            onClick={() => printInvoice(inv)}
                            className="pp-btn pp-btn-ghost pp-btn-sm"
                            aria-label={`Download Invoice ${inv.invoiceNumber}`}
                          >
                            <Download size={14} />
                            Download
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Invoices Pagination */}
              {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', borderTop: '1px solid #E5E7EB' }}>
                  <span className="pp-sm" style={{ color: '#64748B' }}>
                    Page {invoicePage} of {totalPages}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      onClick={() => setInvoicePage(p => Math.max(1, p - 1))}
                      disabled={invoicePage === 1}
                      className="pp-btn pp-btn-secondary pp-btn-sm"
                    >
                      Prev
                    </button>
                    <button
                      onClick={() => setInvoicePage(p => Math.min(totalPages, p + 1))}
                      disabled={invoicePage === totalPages}
                      className="pp-btn pp-btn-secondary pp-btn-sm"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Section 5: FAQs ───────────────────────────── */}
      <div>
        <h2 className="pp-h2" style={{ color: '#111827', marginBottom: 20 }}>Frequently Asked Questions</h2>
        <div className="space-y-3">
          {[
            { q: 'Can I cancel anytime?', a: 'Yes, absolutely. You can cancel or change your plan at any point directly from this dashboard or by contacting WhatsApp support.' },
            { q: 'Will I lose my data?', a: 'No. Even if you cancel, your existing records, transactions, and reports remain securely stored inside your offline package.' },
            { q: 'Can I change plans later?', a: 'Yes. You can upgrade or downgrade between Free, Starter, and Professional plans instantly with prorated credits.' },
            { q: 'Do you offer refunds?', a: 'We offer a 7-day money-back guarantee if you are not fully satisfied with our automated UPI reporting speaker.' },
            { q: 'How do I contact support?', a: 'You can tap the WhatsApp support link at the bottom of the page or drop an email to support@paypulse.in.' }
          ].map((item, idx) => {
            const isOpen = !!faqOpen[idx]
            return (
              <div key={idx} className="pp-card-flat" style={{ background: '#FFFFFF', padding: '18px 24px' }}>
                <button
                  onClick={() => toggleFaq(idx)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left',
                    fontFamily: 'inherit', padding: 0
                  }}
                  aria-expanded={isOpen}
                  aria-label={`Expand FAQ: ${item.q}`}
                >
                  <span style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>{item.q}</span>
                  <ChevronDown
                    size={18}
                    style={{
                      color: '#94A3B8', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform .2s ease'
                    }}
                  />
                </button>
                {isOpen && (
                  <p className="pp-body" style={{ marginTop: 12, fontSize: 15, color: '#64748B', animation: 'pp-fade-in 0.18s ease' }}>
                    {item.a}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Section 6: Need Help? ─────────────────────── */}
      <div className="pp-card-flat" style={{ padding: '32px', background: '#FFFFFF' }}>
        <h3 className="pp-h3" style={{ marginBottom: 4 }}>Need help choosing a plan?</h3>
        <p className="pp-body" style={{ color: '#64748B', fontSize: 15, marginBottom: 24 }}>
          Get in touch with our team of specialists for assistance.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <a
            href="https://wa.me/919999999999"
            target="_blank"
            className="pp-btn pp-btn-primary"
            aria-label="Contact WhatsApp Support"
          >
            <MessageSquare size={16} />
            WhatsApp Support
          </a>
          <a
            href="mailto:support@paypulse.in"
            className="pp-btn pp-btn-secondary"
            aria-label="Contact Email Support"
          >
            <Mail size={16} />
            Email Support
          </a>
          <a
            href="#"
            className="pp-btn pp-btn-ghost"
            aria-label="View Documentation"
          >
            <BookOpen size={16} />
            Documentation
          </a>
        </div>
      </div>
    </div>
  )

  function handleDownloadAllReports() {
    const csvContent = [
      ['Date', 'Invoice #', 'Plan', 'Amount'],
      ...invoices.map(inv => [inv.billingDate, inv.invoiceNumber, inv.plan, inv.amount.toString()])
    ].map(r => r.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.setAttribute('download', 'PayPulse_Invoices_Report.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}
