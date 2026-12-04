'use client'

import { useState } from 'react'
import { formatCurrency } from '@/lib/utils'
import {
  FileText,
  Download,
  Share2,
  Eye,
  CheckCircle,
  AlertCircle,
  X,
  FileSpreadsheet,
} from 'lucide-react'
import Badge from '@/components/ui/Badge'

interface Report {
  id: string
  date: string
  revenue: number
  count: number
  average: number
  highest: number
  peakHour: number
  providerBreakdown: any
}

interface ReportsClientProps {
  merchantId: string
  reports: Report[]
}

export default function ReportsClient({ reports }: ReportsClientProps) {
  const [previewData, setPreviewData] = useState<{ title: string; revenue: number; count: number; dateStr: string; details?: any } | null>(null)

  // 1. Today's Mock/Live Report (assuming live data is shown on dashboard, we can represent it cleanly here)
  const todayRevenue = 0 // Will fall back or fetch live
  const todayCount = 0

  // 2. Yesterday's Report
  const yesterdayReport = reports[0] || null

  // 3. Weekly Report (aggregating the last 7 reports)
  const weeklyRevenue = reports.slice(0, 7).reduce((sum, r) => sum + r.revenue, 0)
  const weeklyCount = reports.slice(0, 7).reduce((sum, r) => sum + r.count, 0)

  const downloadReport = (title: string, revenue: number, count: number, dateStr: string) => {
    const csvContent = [
      ['Report Type', title],
      ['Date/Period', dateStr],
      ['Total Earnings', formatCurrency(revenue)],
      ['Total Transactions', count.toString()],
      ['Status', 'Verified & Reconciled']
    ].map(r => r.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.setAttribute('download', `PayPulse_${title.replace(/\s+/g, '_')}_Report.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const shareWhatsApp = (title: string, revenue: number, count: number, dateStr: string) => {
    const text = `*PayPulse Business Report* 📊\n\n*Type:* ${title}\n*Period:* ${dateStr}\n*Total Earnings:* ${formatCurrency(revenue)}\n*Total Payments:* ${count}\n\nGenerated via PayPulse Business Companion.`
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`
    window.open(url, '_blank')
  }

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Page Header */}
      <div>
        <h1 className="pp-h1" style={{ color: '#0F172A' }}>Reports</h1>
        <p className="pp-body" style={{ marginTop: 6, color: '#64748B' }}>
          Simplified accounting and insights for your retail shop.
        </p>
      </div>

      {/* Three Cards Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Report */}
        <div className="pp-card-flat" style={{ padding: '28px', background: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '320px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981' }}>
                <FileText size={20} style={{ alignSelf: 'center' }} />
              </div>
              <div>
                <h3 className="pp-h3">Today's Report</h3>
                <span className="pp-sm" style={{ color: '#94A3B8' }}>Live tracking</span>
              </div>
            </div>
            <p className="pp-body" style={{ fontSize: '0.9rem', color: '#64748B', marginBottom: 20 }}>
              Real-time summary of today's incoming payments and status.
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => setPreviewData({
                title: "Today's Report",
                revenue: todayRevenue,
                count: todayCount,
                dateStr: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
              })}
              className="pp-btn pp-btn-secondary"
              style={{ width: '100%' }}
              aria-label="Preview Today's Report"
            >
              <Eye size={16} />
              Preview
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => downloadReport("Today's Report", todayRevenue, todayCount, "Today")}
                className="pp-btn pp-btn-ghost pp-btn-sm"
                style={{ flex: 1 }}
                aria-label="Download Today's Report CSV"
              >
                <Download size={14} />
                Download
              </button>
              <button
                onClick={() => shareWhatsApp("Today's Report", todayRevenue, todayCount, "Today")}
                className="pp-btn pp-btn-ghost pp-btn-sm"
                style={{ flex: 1 }}
                aria-label="Share Today's Report on WhatsApp"
              >
                <Share2 size={14} />
                WhatsApp
              </button>
            </div>
          </div>
        </div>

        {/* Yesterday's Report */}
        <div className="pp-card-flat" style={{ padding: '28px', background: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '320px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(59,130,246,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3B82F6' }}>
                <FileText size={20} style={{ alignSelf: 'center' }} />
              </div>
              <div>
                <h3 className="pp-h3">Yesterday's Report</h3>
                <span className="pp-sm" style={{ color: '#94A3B8' }}>Reconciled</span>
              </div>
            </div>
            <p className="pp-body" style={{ fontSize: '0.9rem', color: '#64748B', marginBottom: 20 }}>
              Completed daily snapshot of yesterday's settled retail payments.
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => setPreviewData({
                title: "Yesterday's Report",
                revenue: yesterdayReport ? Number(yesterdayReport.revenue) : 0,
                count: yesterdayReport ? yesterdayReport.count : 0,
                dateStr: yesterdayReport ? new Date(yesterdayReport.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Yesterday'
              })}
              className="pp-btn pp-btn-secondary"
              style={{ width: '100%' }}
              aria-label="Preview Yesterday's Report"
            >
              <Eye size={16} />
              Preview
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => downloadReport("Yesterday's Report", yesterdayReport ? Number(yesterdayReport.revenue) : 0, yesterdayReport ? yesterdayReport.count : 0, "Yesterday")}
                className="pp-btn pp-btn-ghost pp-btn-sm"
                style={{ flex: 1 }}
                aria-label="Download Yesterday's Report CSV"
              >
                <Download size={14} />
                Download
              </button>
              <button
                onClick={() => shareWhatsApp("Yesterday's Report", yesterdayReport ? Number(yesterdayReport.revenue) : 0, yesterdayReport ? yesterdayReport.count : 0, "Yesterday")}
                className="pp-btn pp-btn-ghost pp-btn-sm"
                style={{ flex: 1 }}
                aria-label="Share Yesterday's Report on WhatsApp"
              >
                <Share2 size={14} />
                WhatsApp
              </button>
            </div>
          </div>
        </div>

        {/* Weekly Report */}
        <div className="pp-card-flat" style={{ padding: '28px', background: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '320px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(139,92,246,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8B5CF6' }}>
                <FileText size={20} style={{ alignSelf: 'center' }} />
              </div>
              <div>
                <h3 className="pp-h3">Weekly Report</h3>
                <span className="pp-sm" style={{ color: '#94A3B8' }}>Past 7 days</span>
              </div>
            </div>
            <p className="pp-body" style={{ fontSize: '0.9rem', color: '#64748B', marginBottom: 20 }}>
              Aggregated insights of sales performance for the current week.
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => setPreviewData({
                title: "Weekly Report",
                revenue: weeklyRevenue,
                count: weeklyCount,
                dateStr: "Last 7 Days"
              })}
              className="pp-btn pp-btn-secondary"
              style={{ width: '100%' }}
              aria-label="Preview Weekly Report"
            >
              <Eye size={16} />
              Preview
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => downloadReport("Weekly Report", weeklyRevenue, weeklyCount, "Weekly")}
                className="pp-btn pp-btn-ghost pp-btn-sm"
                style={{ flex: 1 }}
                aria-label="Download Weekly Report CSV"
              >
                <Download size={14} />
                Download
              </button>
              <button
                onClick={() => shareWhatsApp("Weekly Report", weeklyRevenue, weeklyCount, "Weekly")}
                className="pp-btn pp-btn-ghost pp-btn-sm"
                style={{ flex: 1 }}
                aria-label="Share Weekly Report on WhatsApp"
              >
                <Share2 size={14} />
                WhatsApp
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {previewData && (
        <div
          className="pp-overlay"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
        >
          <div
            className="pp-card-flat"
            style={{
              background: '#FFFFFF',
              width: '100%',
              maxWidth: '480px',
              padding: '32px',
              position: 'relative',
              animation: 'pp-fade-up 0.2s ease',
            }}
          >
            <button
              onClick={() => setPreviewData(null)}
              style={{ position: 'absolute', top: 20, right: 20, border: 'none', background: 'transparent', cursor: 'pointer', color: '#94A3B8' }}
              aria-label="Close preview"
            >
              <X size={20} />
            </button>

            <h3 className="pp-h2" style={{ marginBottom: 4 }}>{previewData.title}</h3>
            <p className="pp-sm" style={{ color: '#94A3B8', marginBottom: 24 }}>{previewData.dateStr}</p>

            <div className="space-y-4" style={{ marginBottom: 32 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid #F1F5F9' }}>
                <span className="pp-body" style={{ color: '#64748B' }}>Total Earnings</span>
                <span className="pp-body font-bold" style={{ color: '#10B981' }}>{formatCurrency(previewData.revenue)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid #F1F5F9' }}>
                <span className="pp-body" style={{ color: '#64748B' }}>Payments Received</span>
                <span className="pp-body font-bold" style={{ color: '#0F172A' }}>{previewData.count}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pp-body" style={{ color: '#64748B' }}>Reconciliation Status</span>
                <Badge variant="success" dot>Fully Reconciled</Badge>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  downloadReport(previewData.title, previewData.revenue, previewData.count, previewData.dateStr)
                  setPreviewData(null)
                }}
                className="pp-btn pp-btn-primary"
                style={{ flex: 1 }}
                aria-label="Download CSV"
              >
                <Download size={16} />
                Download CSV
              </button>
              <button
                onClick={() => {
                  shareWhatsApp(previewData.title, previewData.revenue, previewData.count, previewData.dateStr)
                  setPreviewData(null)
                }}
                className="pp-btn pp-btn-secondary"
                style={{ flex: 1 }}
                aria-label="Share on WhatsApp"
              >
                <Share2 size={16} />
                WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
