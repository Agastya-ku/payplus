'use client'

import { useState } from 'react'
import { generateTodayAiSummaryAction } from '@/lib/actions/ai-reports.actions'
import { formatCurrency } from '@/lib/utils'
import {
  Brain,
  TrendingUp,
  Users,
  Package,
  AlertOctagon,
  Sparkles,
  RefreshCw,
  Calendar,
  ChevronRight,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react'

interface AiReport {
  id: string
  date: string
  summary: string
  revenuePrediction: number
  staffingSuggestions: string
  inventorySuggestions: string
  unusualPatterns: string
  recommendations: string[]
}

interface AiReportsClientProps {
  initialReports: AiReport[]
  merchantId: string
}

export default function AiReportsClient({
  initialReports,
  merchantId,
}: AiReportsClientProps) {
  const [reports, setReports] = useState<AiReport[]>(initialReports)
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    initialReports[0]?.id || null
  )
  const [isGenerating, setIsGenerating] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const activeReport = reports.find((r) => r.id === selectedReportId)

  // Verify if today's summary is already generated
  const todayStr = new Date().toDateString()
  const isTodayGenerated = reports.some(
    (r) => new Date(r.date).toDateString() === todayStr
  )

  const triggerGeneration = async () => {
    setIsGenerating(true)
    setErrorMsg(null)

    const res = await generateTodayAiSummaryAction(merchantId)
    setIsGenerating(false)

    if (res.success && res.report) {
      const newReport: AiReport = res.report
      setReports((prev) => {
        // Remove existing report for same date if present
        const filtered = prev.filter(
          (r) => new Date(r.date).toDateString() !== new Date(newReport.date).toDateString()
        )
        return [newReport, ...filtered]
      })
      setSelectedReportId(newReport.id)
    } else {
      setErrorMsg(res.error || 'Failed to analyze business summary via OpenAI.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Title & Instant Generate Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-[var(--foreground)]">AI Business Summaries</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-500">
              <Sparkles className="w-3 h-3 animate-pulse" /> OpenAI Powered
            </span>
          </div>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Browse nightly reports, predictive metrics, and operational schedules
          </p>
        </div>

        <div>
          {isGenerating ? (
            <button disabled className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-[var(--muted)] text-[var(--muted-foreground)] font-medium">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Running AI Analysis...
            </button>
          ) : (
            <button
              onClick={triggerGeneration}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-gradient-to-r from-purple-500 to-indigo-600 text-white hover:from-purple-600 hover:to-indigo-700 transition-all shadow-md cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {isTodayGenerated ? 'Regenerate Today\'s Report' : 'Compile Today\'s AI Report'}
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Main Browse Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Side: Report Archives browser */}
        <div className="lg:col-span-1 space-y-3">
          <h3 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider px-1">Report History</h3>
          <div className="max-h-[500px] overflow-y-auto space-y-2 pr-1">
            {reports.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)] p-4 text-center border rounded-lg border-dashed">
                No reports compiled yet. Click compile above.
              </p>
            ) : (
              reports.map((report) => {
                const isActive = report.id === selectedReportId
                const reportDate = new Date(report.date)
                const isToday = reportDate.toDateString() === todayStr

                return (
                  <button
                    key={report.id}
                    onClick={() => setSelectedReportId(report.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer ${
                      isActive
                        ? 'border-purple-500/30 bg-purple-500/5 text-[var(--foreground)]'
                        : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--accent)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[var(--foreground)]">
                        {reportDate.toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                      {isToday && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-bold uppercase">
                          Today
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] truncate mt-1">{report.summary}</p>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right Side: Active Card view */}
        <div className="lg:col-span-3">
          {!activeReport ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-12 text-center text-[var(--muted-foreground)]">
              <Brain className="w-12 h-12 text-purple-500/20 mx-auto mb-4" />
              <h3 className="font-semibold text-base text-[var(--foreground)]">No AI summary selected</h3>
              <p className="text-xs mt-1">Select a compiled summary from the history panel or trigger a new generation.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Executive Summary Glow Card */}
              <div className="relative rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-500/5 to-indigo-500/5 p-6 overflow-hidden">
                <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-purple-500/10 rounded-full blur-[80px] -z-10" />
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                    <Brain className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg text-[var(--foreground)]">
                      AI Summary for {new Date(activeReport.date).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </h2>
                    <p className="text-xs text-[var(--muted-foreground)]">Generated automatically using OpenAI Business Engine</p>
                  </div>
                </div>
                <p className="text-sm text-[var(--foreground)] leading-relaxed italic">
                  "{activeReport.summary}"
                </p>
              </div>

              {/* Grid: Financial and Operational insights */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Revenue Prediction Card */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-10">
                    <TrendingUp className="w-16 h-16 text-emerald-500" />
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] font-semibold uppercase tracking-wider">Tomorrow's Revenue Prediction</p>
                  <p className="text-3xl font-extrabold text-emerald-500 mt-2">
                    {formatCurrency(activeReport.revenuePrediction)}
                  </p>
                  <p className="text-[10px] text-[var(--muted-foreground)] mt-2">
                    Predicted daily growth trajectory based on historical velocity
                  </p>
                </div>

                {/* Staffing Suggestions */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-10">
                    <Users className="w-16 h-16 text-blue-500" />
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] font-semibold uppercase tracking-wider">Staffing Requirements</p>
                  <p className="text-xs text-[var(--foreground)] font-medium leading-relaxed mt-2.5">
                    {activeReport.staffingSuggestions}
                  </p>
                </div>

                {/* Inventory Suggestions */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-10">
                    <Package className="w-16 h-16 text-yellow-500" />
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] font-semibold uppercase tracking-wider">Inventory & Supply Suggestions</p>
                  <p className="text-xs text-[var(--foreground)] font-medium leading-relaxed mt-2.5">
                    {activeReport.inventorySuggestions}
                  </p>
                </div>
              </div>

              {/* Anomaly & Pattern Alert Panel */}
              <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)] flex gap-4">
                <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-500 flex-shrink-0">
                  <AlertOctagon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider">Sales Pattern Anomalies</h4>
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed mt-1">
                    {activeReport.unusualPatterns}
                  </p>
                </div>
              </div>

              {/* 3 Actionable AI Recommendations */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider px-1">Actionable Recommendations</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {activeReport.recommendations.map((rec, i) => (
                    <div
                      key={i}
                      className="p-5 rounded-xl border border-[var(--border)] bg-gradient-to-br from-[var(--card)] to-[var(--background)] flex flex-col justify-between"
                    >
                      <div>
                        <span className="inline-flex w-6 h-6 rounded-full bg-purple-500/10 text-purple-500 text-xs font-extrabold items-center justify-center mb-3">
                          {i + 1}
                        </span>
                        <p className="text-xs text-[var(--foreground)] font-semibold leading-relaxed">
                          {rec}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-purple-500 font-bold mt-4">
                        Action Plan <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
