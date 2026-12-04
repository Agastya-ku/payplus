import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  generateMerchantReport,
  generateCSVReport,
  sendWhatsAppMessage,
} from '@/lib/reports'
import { generateOpenAiSummary } from '@/lib/openai'

export async function GET(req: NextRequest) {
  try {
    // 1. Get current time in HH:MM format
    const now = new Date()
    const currentHour = now.getHours().toString().padStart(2, '0')
    const currentMin = now.getMinutes().toString().padStart(2, '0')
    const currentTimeStr = `${currentHour}:${currentMin}` // e.g. "21:30"

    console.log(`[CRON] Starting report runner at ${currentTimeStr}`)

    // 2. Fetch schedules matching the current time
    const schedules = await prisma.reportSchedule.findMany({
      where: {
        scheduledTime: currentTimeStr,
        isEnabled: true,
      },
      include: {
        merchant: true,
      },
    })

    const reportDate = new Date()
    // Report represents today's full stats

    for (const schedule of schedules) {
      try {
        // Generate metrics
        const reportData = await generateMerchantReport(schedule.merchantId, reportDate)
        const csvContent = generateCSVReport(reportData)

        // Save report to database
        const report = await prisma.businessReport.upsert({
          where: {
            merchantId_date: {
              merchantId: schedule.merchantId,
              date: reportDate,
            },
          },
          update: {
            revenue: reportData.revenue,
            count: reportData.count,
            average: reportData.average,
            highest: reportData.highest,
            peakHour: reportData.peakHour,
            providerBreakdown: reportData.providerBreakdown,
            comparisonDay: reportData.comparisonDay,
            comparisonWeek: reportData.comparisonWeek,
          },
          create: {
            merchantId: schedule.merchantId,
            date: reportDate,
            revenue: reportData.revenue,
            count: reportData.count,
            average: reportData.average,
            highest: reportData.highest,
            peakHour: reportData.peakHour,
            providerBreakdown: reportData.providerBreakdown,
            comparisonDay: reportData.comparisonDay,
            comparisonWeek: reportData.comparisonWeek,
          },
        })

        // Generate AI Business Summary report via OpenAI
        const aiSummaryData = await generateOpenAiSummary({
          date: reportDate,
          revenue: reportData.revenue,
          count: reportData.count,
          average: reportData.average,
          highest: reportData.highest,
          peakHour: reportData.peakHour,
          providerBreakdown: reportData.providerBreakdown,
          comparisonDay: reportData.comparisonDay,
          comparisonWeek: reportData.comparisonWeek,
        })

        // Save AI report to PostgreSQL database
        await prisma.aiBusinessSummary.upsert({
          where: {
            merchantId_date: {
              merchantId: schedule.merchantId,
              date: reportDate,
            },
          },
          update: {
            summary: aiSummaryData.summary,
            revenuePrediction: aiSummaryData.revenuePrediction,
            staffingSuggestions: aiSummaryData.staffingSuggestions,
            inventorySuggestions: aiSummaryData.inventorySuggestions,
            unusualPatterns: aiSummaryData.unusualPatterns,
            recommendations: aiSummaryData.recommendations,
          },
          create: {
            merchantId: schedule.merchantId,
            date: reportDate,
            summary: aiSummaryData.summary,
            revenuePrediction: aiSummaryData.revenuePrediction,
            staffingSuggestions: aiSummaryData.staffingSuggestions,
            inventorySuggestions: aiSummaryData.inventorySuggestions,
            unusualPatterns: aiSummaryData.unusualPatterns,
            recommendations: aiSummaryData.recommendations,
          },
        })

        // Format message content
        const comparisonDaySymbol = reportData.comparisonDay >= 0 ? '📈 +' : '📉 '
        const comparisonWeekSymbol = reportData.comparisonWeek >= 0 ? '📈 +' : '📉 '

        const messageText = `
*PayPulse Daily Business Report*
Date: ${reportDate.toDateString()}
-----------------------------------
💵 *Revenue:* ₹${reportData.revenue.toLocaleString('en-IN')}
📊 *Transactions:* ${reportData.count} txns
⚡ *Average Payment:* ₹${reportData.average.toFixed(2)}
🏆 *Highest Payment:* ₹${reportData.highest.toLocaleString('en-IN')}
🕒 *Peak Business Hour:* ${reportData.peakHour.toString().padStart(2, '0')}:00

*Comparisons:*
• vs Yesterday: ${comparisonDaySymbol}${reportData.comparisonDay.toFixed(1)}%
• vs Last Week: ${comparisonWeekSymbol}${reportData.comparisonWeek.toFixed(1)}%

*Top App Share:*
${Object.entries(reportData.providerBreakdown)
  .map(([app, amt]) => `• ${app}: ₹${amt.toLocaleString('en-IN')}`)
  .join('\n')}
-----------------------------------
Built with ❤️ by PayPulse.
        `.trim()

        // Create delivery logs and send
        for (const recipient of schedule.recipients) {
          const log = await prisma.reportDeliveryLog.create({
            data: {
              reportId: report.id,
              recipient,
              status: 'PENDING',
            },
          })

          // Execute delivery
          const delivery = await sendWhatsAppMessage(recipient, messageText)
          if (delivery.success) {
            await prisma.reportDeliveryLog.update({
              where: { id: log.id },
              data: {
                status: 'SENT',
                attempts: 1,
                lastAttemptAt: new Date(),
              },
            })
          } else {
            await prisma.reportDeliveryLog.update({
              where: { id: log.id },
              data: {
                status: 'FAILED',
                attempts: 1,
                lastAttemptAt: new Date(),
                errorMessage: delivery.errorMessage,
              },
            })
          }
        }
      } catch (err: any) {
        console.error(`[CRON] Error processing schedule for merchant ${schedule.merchantId}:`, err)
      }
    }

    // 3. Retry engine: find previously failed logs (status FAILED, attempts < 3) and retry
    const failedLogs = await prisma.reportDeliveryLog.findMany({
      where: {
        status: 'FAILED',
        attempts: { lt: 3 },
      },
      include: {
        report: true,
      },
    })

    console.log(`[CRON] Retrying ${failedLogs.length} failed delivery logs`)

    for (const log of failedLogs) {
      try {
        const reportDate = new Date(log.report.date)
        const messageText = `
*PayPulse Daily Business Report [RETRY]*
Date: ${reportDate.toDateString()}
-----------------------------------
💵 *Revenue:* ₹${Number(log.report.revenue).toLocaleString('en-IN')}
📊 *Transactions:* ${log.report.count} txns
⚡ *Average Payment:* ₹${Number(log.report.average).toFixed(2)}
🏆 *Highest Payment:* ₹${Number(log.report.highest).toLocaleString('en-IN')}
-----------------------------------
        `.trim()

        await prisma.reportDeliveryLog.update({
          where: { id: log.id },
          data: { status: 'RETRYING' },
        })

        const delivery = await sendWhatsAppMessage(log.recipient, messageText)
        if (delivery.success) {
          await prisma.reportDeliveryLog.update({
            where: { id: log.id },
            data: {
              status: 'SENT',
              attempts: log.attempts + 1,
              lastAttemptAt: new Date(),
              errorMessage: null,
            },
          })
        } else {
          await prisma.reportDeliveryLog.update({
            where: { id: log.id },
            data: {
              status: 'FAILED',
              attempts: log.attempts + 1,
              lastAttemptAt: new Date(),
              errorMessage: delivery.errorMessage,
            },
          })
        }
      } catch (err) {
        console.error(`[CRON] Retry failed for log ID ${log.id}:`, err)
      }
    }

    return NextResponse.json({
      success: true,
      processedSchedules: schedules.length,
      retriedLogs: failedLogs.length,
    })
  } catch (error: any) {
    console.error('[CRON] General error:', error)
    return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 })
  }
}
