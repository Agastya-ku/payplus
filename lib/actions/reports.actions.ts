'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function updateReportSchedule(
  merchantId: string,
  scheduledTime: string,
  recipients: string[],
  isEnabled: boolean
) {
  try {
    // Basic validation of HH:MM
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
    if (!timeRegex.test(scheduledTime)) {
      throw new Error('Invalid time format. Must be HH:MM.')
    }

    // Basic phone number cleaning and validation
    const cleanedRecipients = recipients
      .map((r) => r.trim().replace(/\D/g, ''))
      .filter((r) => r.length >= 10)

    if (isEnabled && cleanedRecipients.length === 0) {
      throw new Error('Please provide at least one valid phone number.')
    }

    await prisma.reportSchedule.upsert({
      where: { merchantId },
      update: {
        scheduledTime,
        recipients: cleanedRecipients,
        isEnabled,
      },
      create: {
        merchantId,
        scheduledTime,
        recipients: cleanedRecipients,
        isEnabled,
      },
    })

    revalidatePath('/reports')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function triggerImmediateReport(merchantId: string) {
  try {
    // Make a GET request to the local cron api endpoint to trigger instant reports
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002'
    const res = await fetch(`${baseUrl}/api/cron/reports`, {
      method: 'GET',
      headers: {
        'Cache-Control': 'no-cache',
      },
    })

    if (!res.ok) {
      throw new Error('Failed to execute report runner API')
    }

    const data = await res.json()
    revalidatePath('/reports')
    return { success: true, processedSchedules: data.processedSchedules, retriedLogs: data.retriedLogs }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
