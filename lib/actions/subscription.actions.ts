'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { PLAN_LIMITS, RAZORPAY_PLANS, generateGstInvoice } from '@/lib/razorpay'

// Manually trigger plan checkout simulation
export async function checkoutSubscriptionAction(merchantId: string, planName: 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE') {
  try {
    const userProfile = await prisma.merchant.findUnique({
      where: { id: merchantId },
      select: { role: true },
    })

    if (userProfile?.role === 'ACCOUNTANT') {
      throw new Error('Accountants are not authorized to modify subscriptions.')
    }

    const limits = PLAN_LIMITS[planName]
    const planDetails = RAZORPAY_PLANS[planName]

    const nextMonth = new Date()
    nextMonth.setMonth(nextMonth.getMonth() + 1)

    // Update subscription
    const sub = await prisma.subscription.upsert({
      where: { merchantId },
      update: {
        plan: planName,
        status: 'ACTIVE',
        transactionLimit: limits.transactionLimit,
        deviceLimit: limits.deviceLimit,
        currentPeriodStart: new Date(),
        currentPeriodEnd: nextMonth,
        razorpaySubId: `sub_razor_${Math.random().toString(36).slice(-8)}`,
      },
      create: {
        merchantId,
        plan: planName,
        status: 'ACTIVE',
        transactionLimit: limits.transactionLimit,
        deviceLimit: limits.deviceLimit,
        currentPeriodStart: new Date(),
        currentPeriodEnd: nextMonth,
        razorpaySubId: `sub_razor_${Math.random().toString(36).slice(-8)}`,
      },
    })

    // Generate GST Invoice
    await generateGstInvoice(merchantId, planDetails.price, planDetails.name)

    // Log update
    await prisma.activityLog.create({
      data: {
        merchantId,
        action: 'SUBSCRIPTION_UPGRADED',
        entityType: 'SUBSCRIPTION',
        entityId: sub.id,
        description: `Successfully upgraded subscription to ${planDetails.name}.`,
      },
    })

    revalidatePath('/subscription')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// Start free trial
export async function startTrialAction(merchantId: string) {
  try {
    const userProfile = await prisma.merchant.findUnique({
      where: { id: merchantId },
      select: { role: true },
    })

    if (userProfile?.role === 'ACCOUNTANT') {
      throw new Error('Accountants are not authorized to modify subscriptions.')
    }

    const nextTwoWeeks = new Date()
    nextTwoWeeks.setDate(nextTwoWeeks.getDate() + 14)

    const sub = await prisma.subscription.upsert({
      where: { merchantId },
      update: {
        plan: 'STARTER',
        status: 'TRIALING',
        transactionLimit: PLAN_LIMITS.STARTER.transactionLimit,
        deviceLimit: PLAN_LIMITS.STARTER.deviceLimit,
        currentPeriodStart: new Date(),
        currentPeriodEnd: nextTwoWeeks,
      },
      create: {
        merchantId,
        plan: 'STARTER',
        status: 'TRIALING',
        transactionLimit: PLAN_LIMITS.STARTER.transactionLimit,
        deviceLimit: PLAN_LIMITS.STARTER.deviceLimit,
        currentPeriodStart: new Date(),
        currentPeriodEnd: nextTwoWeeks,
      },
    })

    // Log trial activation
    await prisma.activityLog.create({
      data: {
        merchantId,
        action: 'SUBSCRIPTION_TRIAL_STARTED',
        entityType: 'SUBSCRIPTION',
        entityId: sub.id,
        description: `Started 14-day free trial on Starter plan.`,
      },
    })

    revalidatePath('/subscription')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
