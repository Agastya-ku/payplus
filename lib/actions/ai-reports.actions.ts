'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { generateOpenAiSummary } from '@/lib/openai'

export async function generateTodayAiSummaryAction(merchantId: string) {
  try {
    const today = new Date()
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999)

    // 1. Gather today's transactions
    const txns = await prisma.transaction.findMany({
      where: {
        merchantId,
        paidAt: { gte: startOfToday, lte: endOfToday },
      },
    })

    const count = txns.length
    const revenue = txns.reduce((sum, tx) => sum + Number(tx.amount), 0)
    const average = count > 0 ? revenue / count : 0
    const highest = txns.reduce((max, tx) => Math.max(max, Number(tx.amount)), 0)

    // Compute hourly distributions
    const hourlyCounts: Record<number, number> = {}
    txns.forEach((tx) => {
      const hr = new Date(tx.paidAt).getHours()
      hourlyCounts[hr] = (hourlyCounts[hr] || 0) + 1
    })

    const peakHour = Object.entries(hourlyCounts).reduce(
      (max, curr) => (curr[1] > max[1] ? curr : max),
      ['-1', 0]
    )
    const peakHourInt = parseInt(peakHour[0], 10)

    // Compute provider volumes
    const providerBreakdown: Record<string, number> = {}
    txns.forEach((tx) => {
      const app = tx.app || 'UPI'
      providerBreakdown[app] = (providerBreakdown[app] || 0) + Number(tx.amount)
    })

    // Compare with yesterday
    const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000)
    const endOfYesterday = new Date(endOfToday.getTime() - 24 * 60 * 60 * 1000)
    const yesterdayTxns = await prisma.transaction.findMany({
      where: {
        merchantId,
        paidAt: { gte: startOfYesterday, lte: endOfYesterday },
      },
    })
    const yesterdayRevenue = yesterdayTxns.reduce((sum, tx) => sum + Number(tx.amount), 0)

    // Compare with last week
    const startOfLastWeek = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000)
    const endOfLastWeek = new Date(endOfToday.getTime() - 7 * 24 * 60 * 60 * 1000)
    const lastWeekTxns = await prisma.transaction.findMany({
      where: {
        merchantId,
        paidAt: { gte: startOfLastWeek, lte: endOfLastWeek },
      },
    })
    const lastWeekRevenue = lastWeekTxns.reduce((sum, tx) => sum + Number(tx.amount), 0)

    const comparisonDay = yesterdayRevenue > 0 
      ? ((revenue - yesterdayRevenue) / yesterdayRevenue) * 100 
      : 0
    const comparisonWeek = lastWeekRevenue > 0 
      ? ((revenue - lastWeekRevenue) / lastWeekRevenue) * 100 
      : 0

    // 2. Generate summary via OpenAI / Mock handler
    const aiSummary = await generateOpenAiSummary({
      date: startOfToday,
      revenue,
      count,
      average,
      highest,
      peakHour: peakHourInt >= 0 ? peakHourInt : 12,
      providerBreakdown,
      comparisonDay,
      comparisonWeek,
    })

    // 3. Upsert to Postgres
    const saved = await prisma.aiBusinessSummary.upsert({
      where: {
        merchantId_date: {
          merchantId,
          date: startOfToday,
        },
      },
      update: {
        summary: aiSummary.summary,
        revenuePrediction: aiSummary.revenuePrediction,
        staffingSuggestions: aiSummary.staffingSuggestions,
        inventorySuggestions: aiSummary.inventorySuggestions,
        unusualPatterns: aiSummary.unusualPatterns,
        recommendations: aiSummary.recommendations,
      },
      create: {
        merchantId,
        date: startOfToday,
        summary: aiSummary.summary,
        revenuePrediction: aiSummary.revenuePrediction,
        staffingSuggestions: aiSummary.staffingSuggestions,
        inventorySuggestions: aiSummary.inventorySuggestions,
        unusualPatterns: aiSummary.unusualPatterns,
        recommendations: aiSummary.recommendations,
      },
    })

    // Create activity log
    await prisma.activityLog.create({
      data: {
        merchantId,
        action: 'REPORT_GENERATED',
        entityType: 'DAILY_SUMMARY',
        entityId: saved.id,
        description: `Successfully compiled AI Daily Business Summary for today.`,
      },
    })

    revalidatePath('/ai-reports')
    return {
      success: true,
      report: {
        id: saved.id,
        date: saved.date.toISOString(),
        summary: saved.summary,
        revenuePrediction: Number(saved.revenuePrediction),
        staffingSuggestions: saved.staffingSuggestions,
        inventorySuggestions: saved.inventorySuggestions,
        unusualPatterns: saved.unusualPatterns,
        recommendations: saved.recommendations,
      },
    }
  } catch (error: any) {
    console.error('Server action generation error:', error)
    return { success: false, error: error.message }
  }
}
