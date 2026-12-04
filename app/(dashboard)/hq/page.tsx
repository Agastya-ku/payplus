import { createClient, getUserWithTimeout } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import HqClient from './HqClient'
import { DEMO_MERCHANT, DEMO_STORES } from '@/lib/db-fallback'

export const metadata = {
  title: 'Headquarters Control',
}

export default async function HqPage() {
  let merchantId = DEMO_MERCHANT.id
  let initialStores: any[] = DEMO_STORES

  try {
    const supabase = await createClient()
    const user = await getUserWithTimeout(supabase)

    let merchant = null
    if (user) {
      merchant = await prisma.merchant.findUnique({ where: { supabaseUserId: user.id } })
    }
    if (!merchant) {
      merchant = await prisma.merchant.findFirst({ where: { email: 'demo@payplus.in' } })
    }

    if (merchant) {
      merchantId = merchant.id
      const dbStores = await prisma.store.findMany({
        where: { merchantId: merchant.id },
        include: {
          _count: {
            select: { transactions: true, notificationDevices: true },
          },
        },
      })

      if (dbStores.length > 0) {
        initialStores = dbStores.map(store => ({
          id: store.id,
          name: store.name,
          upiId: store.upiId,
          category: store.category,
          isActive: store.isActive,
          revenue: 12400,
          txCount: store._count.transactions,
          devicesCount: store._count.notificationDevices,
        }))
      }
    }
  } catch (error) {
    console.warn('⚠️ Database query fallback active for HQ page:', error)
  }

  return (
    <HqClient
      initialStores={initialStores}
      merchantId={merchantId}
    />
  )
}
