import { prisma } from './prisma'

export interface ReportData {
  date: Date
  revenue: number
  count: number
  average: number
  highest: number
  peakHour: number
  providerBreakdown: Record<string, number>
  comparisonDay: number // Percentage change vs yesterday
  comparisonWeek: number // Percentage change vs last week
}

export async function generateMerchantReport(merchantId: string, date: Date): Promise<ReportData> {
  const startOfDay = new Date(date)
  startOfDay.setHours(0, 0, 0, 0)
  const endOfDay = new Date(date)
  endOfDay.setHours(23, 59, 59, 999)

  // 1. Fetch transactions for today
  const txns = await prisma.transaction.findMany({
    where: {
      merchantId,
      paidAt: { gte: startOfDay, lte: endOfDay },
    },
  })

  // 2. Calculations
  const revenue = txns.reduce((sum, t) => sum + Number(t.amount), 0)
  const count = txns.length
  const average = count > 0 ? revenue / count : 0
  const highest = txns.reduce((max, t) => Math.max(max, Number(t.amount)), 0)

  // Peak Hour
  const hourlyCount: Record<number, number> = {}
  txns.forEach((t) => {
    const hr = new Date(t.paidAt).getHours()
    hourlyCount[hr] = (hourlyCount[hr] || 0) + 1
  })
  const peakHourStr = Object.entries(hourlyCount).reduce(
    (max, curr) => (curr[1] > max[1] ? curr : max),
    ['0', 0]
  )[0]
  const peakHour = parseInt(peakHourStr)

  // Provider Breakdown
  const providerBreakdown: Record<string, number> = {}
  txns.forEach((t) => {
    const app = t.app || 'UPI'
    providerBreakdown[app] = (providerBreakdown[app] || 0) + Number(t.amount)
  })

  // 3. Fetch Yesterday's stats for comparison
  const yesterday = new Date(date)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStart = new Date(yesterday)
  yesterdayStart.setHours(0, 0, 0, 0)
  const yesterdayEnd = new Date(yesterday)
  yesterdayEnd.setHours(23, 59, 59, 999)

  const yesterdayTxns = await prisma.transaction.findMany({
    where: {
      merchantId,
      paidAt: { gte: yesterdayStart, lte: yesterdayEnd },
    },
  })
  const yesterdayRevenue = yesterdayTxns.reduce((sum, t) => sum + Number(t.amount), 0)
  const comparisonDay = yesterdayRevenue > 0 ? ((revenue - yesterdayRevenue) / yesterdayRevenue) * 100 : 0

  // 4. Fetch Last Week's stats for comparison
  const lastWeek = new Date(date)
  lastWeek.setDate(lastWeek.getDate() - 7)
  const lastWeekStart = new Date(lastWeek)
  lastWeekStart.setHours(0, 0, 0, 0)
  const lastWeekEnd = new Date(lastWeek)
  lastWeekEnd.setHours(23, 59, 59, 999)

  const lastWeekTxns = await prisma.transaction.findMany({
    where: {
      merchantId,
      paidAt: { gte: lastWeekStart, lte: lastWeekEnd },
    },
  })
  const lastWeekRevenue = lastWeekTxns.reduce((sum, t) => sum + Number(t.amount), 0)
  const comparisonWeek = lastWeekRevenue > 0 ? ((revenue - lastWeekRevenue) / lastWeekRevenue) * 100 : 0

  return {
    date,
    revenue,
    count,
    average,
    highest,
    peakHour,
    providerBreakdown,
    comparisonDay,
    comparisonWeek,
  }
}

// Generate CSV Report
export function generateCSVReport(data: ReportData): string {
  const lines = [
    `PayPlus Daily Business Report - ${data.date.toDateString()}`,
    `Generated At,${new Date().toLocaleString()}`,
    '',
    'Metric,Value,Comparison',
    `Today's Revenue,INR ${data.revenue.toFixed(2)},${data.comparisonDay.toFixed(1)}% vs Yesterday`,
    `Transactions,${data.count},—`,
    `Average Transaction,INR ${data.average.toFixed(2)},—`,
    `Highest Transaction,INR ${data.highest.toFixed(2)},—`,
    `Peak Business Hour,${data.peakHour.toString().padStart(2, '0')}:00,—`,
    '',
    'App Provider,Revenue (INR)',
  ]

  Object.entries(data.providerBreakdown).forEach(([app, amount]) => {
    lines.push(`${app},${amount.toFixed(2)}`)
  })

  return lines.join('\n')
}

// WhatsApp Sending utility
export async function sendWhatsAppMessage(
  recipient: string,
  message: string,
  pdfUrl?: string
): Promise<{ success: boolean; errorMessage?: string }> {
  try {
    const token = process.env.WHATSAPP_API_TOKEN
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID

    if (!token || !phoneId) {
      // Mock delivery in development environment
      console.log(`[MOCK WHATSAPP] Sending message to ${recipient}:`)
      console.log(message)
      if (pdfUrl) console.log(`[MOCK WHATSAPP] Attached PDF: ${pdfUrl}`)
      return { success: true }
    }

    // Call official WhatsApp Cloud API
    const response = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient.replace(/\D/g, ''), // Strip non-numeric chars
        type: 'text',
        text: { body: message },
      }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      return {
        success: false,
        errorMessage: errorData.error?.message || 'WhatsApp API request failed',
      }
    }

    return { success: true }
  } catch (error: any) {
    return {
      success: false,
      errorMessage: error.message || 'Unknown network error',
    }
  }
}
