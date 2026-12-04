import { createClient, getUserWithTimeout } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import SubscriptionClient from './SubscriptionClient'
import { DEMO_MERCHANT } from '@/lib/db-fallback'

export const metadata = {
  title: 'Billing & Subscriptions',
}

export default async function SubscriptionPage() {
  let merchantId = DEMO_MERCHANT.id
  let serializedSub: { plan: string; status: string; transactionLimit: number; deviceLimit: number; currentPeriodEnd: string | null } | null = {
    plan: DEMO_MERCHANT.subscription.plan,
    status: DEMO_MERCHANT.subscription.status,
    transactionLimit: 999999,
    deviceLimit: 5,
    currentPeriodEnd: DEMO_MERCHANT.subscription.currentPeriodEnd,
  }
  let serializedInvoices: any[] = []
  let currentTxCount = 24
  let currentDevicesCount = 1
  let currentStoresCount = 2
  let currentReportsCount = 30

  try {
    const supabase = await createClient()
    const user = await getUserWithTimeout(supabase)

    let merchant = null
    if (user) {
      merchant = await prisma.merchant.findUnique({
        where: { supabaseUserId: user.id },
        include: {
          subscription: true,
          invoices: { orderBy: { billingDate: 'desc' } },
        },
      })
    }

    if (!merchant) {
      merchant = await prisma.merchant.findFirst({
        where: { email: 'demo@payplus.in' },
        include: {
          subscription: true,
          invoices: { orderBy: { billingDate: 'desc' } },
        },
      })
    }

    if (merchant) {
      merchantId = merchant.id

      if (merchant.subscription) {
        serializedSub = {
          plan: merchant.subscription.plan,
          status: merchant.subscription.status,
          transactionLimit: merchant.subscription.transactionLimit,
          deviceLimit: merchant.subscription.deviceLimit,
          currentPeriodEnd: merchant.subscription.currentPeriodEnd ? merchant.subscription.currentPeriodEnd.toISOString() : null,
        }
      }

      serializedInvoices = merchant.invoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        amount: Number(inv.amount),
        gstAmount: Number(inv.gstAmount),
        plan: inv.plan,
        status: inv.status,
        billingDate: inv.billingDate.toISOString(),
      }))
    }
  } catch (error) {
    console.warn('⚠️ Database query fallback active for Subscription:', error)
  }

  return (
    <SubscriptionClient
      subscription={serializedSub}
      invoices={serializedInvoices}
      currentTxCount={currentTxCount}
      currentDevicesCount={currentDevicesCount}
      currentStoresCount={currentStoresCount}
      currentReportsCount={currentReportsCount}
      merchantId={merchantId}
    />
  )
}
