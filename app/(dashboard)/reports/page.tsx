import { createClient, getUserWithTimeout } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import ReportsClient from './ReportsClient'
import { DEMO_MERCHANT } from '@/lib/db-fallback'

export const metadata = {
  title: 'Automated Reports',
}

export default async function ReportsPage() {
  let merchantId = DEMO_MERCHANT.id
  let serializedReports: any[] = []

  try {
    const supabase = await createClient()
    const user = await getUserWithTimeout(supabase)

    let merchant = null
    if (user) {
      merchant = await prisma.merchant.findUnique({
        where: { supabaseUserId: user.id },
        include: {
          reports: { orderBy: { date: 'desc' }, take: 30 },
        },
      })
    }
    if (!merchant) {
      merchant = await prisma.merchant.findFirst({
        where: { email: 'demo@payplus.in' },
        include: {
          reports: { orderBy: { date: 'desc' }, take: 30 },
        },
      })
    }

    if (merchant) {
      merchantId = merchant.id
      serializedReports = merchant.reports.map((r) => ({
        id: r.id,
        date: r.date.toISOString(),
        revenue: Number(r.revenue),
        count: r.count,
        average: Number(r.average),
        highest: Number(r.highest),
        peakHour: r.peakHour,
        providerBreakdown: r.providerBreakdown,
        comparisonDay: r.comparisonDay,
        comparisonWeek: r.comparisonWeek,
      }))
    }
  } catch (error) {
    console.warn('⚠️ Database query fallback active for Reports:', error)
  }

  return (
    <ReportsClient
      merchantId={merchantId}
      reports={serializedReports}
    />
  )
}
