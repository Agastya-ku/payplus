import { createClient, getUserWithTimeout } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import SettingsClient from './SettingsClient'
import { DEMO_MERCHANT, DEMO_STORES, DEMO_DEVICES } from '@/lib/db-fallback'

export const metadata = {
  title: 'Settings & Billing',
}

export default async function SettingsPage() {
  let serializedMerchant = {
    id: DEMO_MERCHANT.id,
    fullName: DEMO_MERCHANT.fullName,
    phone: DEMO_MERCHANT.phone as string | null,
    language: DEMO_MERCHANT.language,
    voiceAlert: DEMO_MERCHANT.voiceAlert,
    whatsappNumber: DEMO_MERCHANT.whatsappNumber as string | null,
    reportTime: DEMO_MERCHANT.reportTime,
    role: DEMO_MERCHANT.role,
  }

  let primaryStore: { name: string } | null = { name: DEMO_STORES[0].name }
  let accountants: any[] = []
  let serializedSub: { plan: string; status: string; currentPeriodEnd: string | null } | null = DEMO_MERCHANT.subscription
  let devices: any[] = DEMO_DEVICES

  try {
    const supabase = await createClient()
    const user = await getUserWithTimeout(supabase)

    let merchant = null
    if (user) {
      merchant = await prisma.merchant.findUnique({
        where: { supabaseUserId: user.id },
        include: {
          subscription: true,
          notificationDevices: { orderBy: { lastSeenAt: 'desc' } },
        },
      })
    }

    if (!merchant) {
      merchant = await prisma.merchant.findFirst({
        where: { email: 'demo@payplus.in' },
        include: {
          subscription: true,
          notificationDevices: { orderBy: { lastSeenAt: 'desc' } },
        },
      })
    }

    if (merchant) {
      serializedMerchant = {
        id: merchant.id,
        fullName: merchant.fullName,
        phone: merchant.phone,
        language: merchant.language,
        voiceAlert: merchant.voiceAlert,
        whatsappNumber: merchant.whatsappNumber,
        reportTime: merchant.reportTime,
        role: merchant.role,
      }

      const pStore = await prisma.store.findFirst({
        where: { merchantId: merchant.id },
        orderBy: { createdAt: 'asc' },
      })
      if (pStore) primaryStore = { name: pStore.name }

      const dbAccountants = await prisma.merchant.findMany({
        where: { parentMerchantId: merchant.id, role: 'ACCOUNTANT' },
        select: { id: true, fullName: true, email: true, phone: true },
      })
      accountants = dbAccountants

      if (merchant.subscription) {
        serializedSub = {
          plan: merchant.subscription.plan,
          status: merchant.subscription.status,
          currentPeriodEnd: merchant.subscription.currentPeriodEnd ? merchant.subscription.currentPeriodEnd.toISOString() : null,
        }
      }

      if (merchant.notificationDevices.length > 0) {
        devices = merchant.notificationDevices.map(d => ({
          id: d.id,
          name: d.name,
          deviceModel: d.deviceModel,
          isActive: d.isActive,
          lastSeenAt: d.lastSeenAt ? d.lastSeenAt.toISOString() : null,
        }))
      }
    }
  } catch (error) {
    console.warn('⚠️ Database query fallback active for Settings:', error)
  }

  return (
    <SettingsClient
      merchant={serializedMerchant}
      primaryStore={primaryStore}
      accountants={accountants}
      subscription={serializedSub}
      devices={devices}
    />
  )
}
