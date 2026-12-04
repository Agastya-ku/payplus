import { createClient, getUserWithTimeout } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import DashboardClient from './DashboardClient'
import { DEMO_MERCHANT, DEMO_STORES, DEMO_TRANSACTIONS, DEMO_DEVICES } from '@/lib/db-fallback'

export const metadata = {
  title: 'Merchant Dashboard',
}

export default async function DashboardPage() {
  let merchantName = DEMO_MERCHANT.fullName
  let merchantId = DEMO_MERCHANT.id
  let stores = DEMO_STORES.map(s => ({ id: s.id, name: s.name }))
  let initialTransactions: any[] = DEMO_TRANSACTIONS
  let devices: any[] = DEMO_DEVICES

  try {
    const supabase = await createClient()
    const user = await getUserWithTimeout(supabase)

    let dbMerchant = null
    if (user) {
      dbMerchant = await prisma.merchant.findUnique({
        where: { supabaseUserId: user.id },
        include: { notificationDevices: { orderBy: { lastSeenAt: 'desc' } } },
      })
    }

    if (!dbMerchant) {
      dbMerchant = await prisma.merchant.findFirst({
        where: { email: 'demo@payplus.in' },
        include: { notificationDevices: { orderBy: { lastSeenAt: 'desc' } } },
      })
    }

    if (dbMerchant) {
      merchantId = dbMerchant.id
      merchantName = dbMerchant.fullName

      const [dbStores, dbTxns] = await Promise.all([
        prisma.store.findMany({
          where: { merchantId: dbMerchant.id },
          select: { id: true, name: true },
        }),
        prisma.transaction.findMany({
          where: { merchantId: dbMerchant.id },
          orderBy: { paidAt: 'desc' },
          take: 50,
        }),
      ])

      if (dbStores.length > 0) stores = dbStores
      if (dbTxns.length > 0) {
        initialTransactions = dbTxns.map((t) => ({
          id: t.id,
          amount: Number(t.amount),
          senderName: t.senderName,
          senderUpiId: t.senderUpiId,
          upiRefId: t.upiRefId || '',
          app: t.app,
          status: t.status,
          isFlagged: t.isFlagged,
          paidAt: t.paidAt.toISOString(),
          createdAt: t.createdAt.toISOString(),
          rawNotification: t.rawNotification,
          storeId: t.storeId,
        }))
      }

      if (dbMerchant.notificationDevices.length > 0) {
        devices = dbMerchant.notificationDevices.map((d) => ({
          id: d.id,
          name: d.name,
          lastSeenAt: d.lastSeenAt ? d.lastSeenAt.toISOString() : null,
          isActive: d.isActive,
        }))
      }
    }
  } catch (error) {
    console.warn('⚠️ Database query fallback active for Dashboard:', error)
  }

  const earnings = initialTransactions.reduce((s, t) => s + (t.amount || 0), 0)
  const stats = {
    revenue: earnings,
    count: initialTransactions.length,
    highest: initialTransactions.reduce((m, t) => Math.max(m, t.amount || 0), 0),
    average: initialTransactions.length ? earnings / initialTransactions.length : 0,
  }

  return (
    <DashboardClient
      initialTransactions={initialTransactions}
      initialSummaries={[]}
      initialStats={stats}
      devices={devices}
      merchantId={merchantId}
      stores={stores}
      merchantName={merchantName}
    />
  )
}
