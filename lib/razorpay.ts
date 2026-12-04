import { prisma } from './prisma'

export interface RazorpaySubscriptionPlan {
  id: string
  name: string
  price: number
  billingPeriod: 'daily' | 'monthly' | 'yearly'
}

export const PLAN_LIMITS: Record<string, { transactionLimit: number; deviceLimit: number }> = {
  FREE: { transactionLimit: 100, deviceLimit: 1 },
  STARTER: { transactionLimit: 1000, deviceLimit: 2 },
  PROFESSIONAL: { transactionLimit: 10000, deviceLimit: 5 },
  ENTERPRISE: { transactionLimit: 1000000, deviceLimit: 50 },
}

export const RAZORPAY_PLANS: Record<string, RazorpaySubscriptionPlan> = {
  STARTER: { id: 'plan_starter_001', name: 'Starter Plan', price: 499, billingPeriod: 'monthly' },
  PROFESSIONAL: { id: 'plan_pro_002', name: 'Professional Plan', price: 999, billingPeriod: 'monthly' },
  ENTERPRISE: { id: 'plan_ent_003', name: 'Enterprise Plan', price: 4999, billingPeriod: 'monthly' },
}

// Check and enforce merchant usage limits (called during Android ingestion)
export async function verifyUsageLimits(merchantId: string): Promise<{ allowed: boolean; reason?: string }> {
  const sub = await prisma.subscription.findUnique({
    where: { merchantId },
  })

  const currentPlan = sub?.plan || 'FREE'
  const limits = PLAN_LIMITS[currentPlan]

  // Count transactions in the current billing period
  const startPeriod = sub?.currentPeriodStart || new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  
  const txCount = await prisma.transaction.count({
    where: {
      merchantId,
      createdAt: { gte: startPeriod },
    },
  })

  if (txCount >= limits.transactionLimit) {
    return {
      allowed: false,
      reason: `Monthly ingestion transaction limit reached for the ${currentPlan} plan (${txCount}/${limits.transactionLimit} used). Please upgrade to clear limits.`,
    }
  }

  return { allowed: true }
}

// Generate GST visual invoice details
export async function generateGstInvoice(
  merchantId: string,
  amount: number,
  planName: string
) {
  const invoiceNumber = `INV-${Date.now().toString().slice(-8)}`
  const basePrice = amount / 1.18 // 18% GST calculation
  const gstAmount = amount - basePrice

  const invoice = await prisma.invoice.create({
    data: {
      merchantId,
      amount: Number(amount),
      gstAmount: Number(gstAmount),
      plan: planName as any,
      status: 'PAID',
      invoiceNumber,
      billingDate: new Date(),
    },
  })

  return invoice
}
