import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import AiReportsClient from './AiReportsClient'

export const metadata = {
  title: 'AI Business Insights',
}

export default async function AiReportsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const merchant = await prisma.merchant.findUnique({
    where: { supabaseUserId: user.id },
  })

  if (!merchant) redirect('/login')

  // Fetch all AI Summaries for this merchant
  const summaries = await prisma.aiBusinessSummary.findMany({
    where: { merchantId: merchant.id },
    orderBy: { date: 'desc' },
  })

  const serializedReports = summaries.map((report) => ({
    id: report.id,
    date: report.date.toISOString(),
    summary: report.summary,
    revenuePrediction: Number(report.revenuePrediction),
    staffingSuggestions: report.staffingSuggestions,
    inventorySuggestions: report.inventorySuggestions,
    unusualPatterns: report.unusualPatterns,
    recommendations: report.recommendations,
  }))

  return (
    <AiReportsClient
      initialReports={serializedReports}
      merchantId={merchant.id}
    />
  )
}
