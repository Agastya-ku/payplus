import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import AdminClient from './AdminClient'

export const metadata = {
  title: 'System Administration',
}

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const merchant = await prisma.merchant.findUnique({
    where: { supabaseUserId: user.id },
  })

  // Security Gate: Verify Role is ADMIN
  if (!merchant || merchant.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  // 1. Gather SaaS KPIs
  const totalMerchants = await prisma.merchant.count()
  const totalTransactions = await prisma.transaction.count()
  
  // Calculate MRR
  const activeSubscriptions = await prisma.subscription.findMany({
    where: { status: 'ACTIVE' },
  })

  let mrr = 0
  activeSubscriptions.forEach((sub) => {
    if (sub.plan === 'STARTER') mrr += 499
    if (sub.plan === 'PROFESSIONAL') mrr += 999
    if (sub.plan === 'ENTERPRISE') mrr += 4999
  })

  const openTickets = await prisma.supportTicket.count({
    where: { status: 'OPEN' },
  })

  // 2. Fetch active helpdesk tickets queue
  const unresolvedTickets = await prisma.supportTicket.findMany({
    where: { status: 'OPEN' },
    orderBy: { createdAt: 'desc' },
    include: { merchant: true },
  })

  const tickets = unresolvedTickets.map((t) => ({
    id: t.id,
    subject: t.subject,
    description: t.description,
    priority: t.priority,
    status: t.status,
    createdAt: t.createdAt.toISOString(),
    merchantName: t.merchant.fullName,
    merchantEmail: t.merchant.email,
  }))

  // 3. Fetch activity log audit trails
  const logs = await prisma.activityLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 30,
    include: { merchant: true },
  })

  const auditLogs = logs.map((log) => ({
    id: log.id,
    action: log.action,
    description: log.description,
    createdAt: log.createdAt.toISOString(),
    merchantName: log.merchant.fullName,
  }))

  return (
    <AdminClient
      stats={{
        totalMerchants,
        totalTransactions,
        mrr,
        openTickets,
      }}
      tickets={tickets}
      auditLogs={auditLogs}
      adminSupabaseId={user.id}
    />
  )
}
