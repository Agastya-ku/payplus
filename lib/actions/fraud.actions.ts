'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function resolveFalsePositive(transactionId: string) {
  try {
    const tx = await prisma.transaction.findUnique({
      where: { id: transactionId },
    })

    if (!tx) {
      throw new Error('Transaction not found')
    }

    // Toggle flag to false
    const updated = await prisma.transaction.update({
      where: { id: transactionId },
      data: {
        isFlagged: false,
        fraudScore: 0,
        fraudReason: null,
      },
    })

    // Log the whitelisting action in ActivityLog
    await prisma.activityLog.create({
      data: {
        merchantId: tx.merchantId,
        action: 'FRAUD_RESOLVED',
        entityType: 'TRANSACTION',
        entityId: tx.id,
        description: `Merchant marked transaction ref ${tx.upiRefId || '—'} as a false positive. Whitelisted.`,
      },
    })

    // Decrement flagged transaction count in DailySummary
    const txDate = new Date(tx.paidAt)
    const today = new Date(txDate.getFullYear(), txDate.getMonth(), txDate.getDate())
    
    await prisma.dailySummary.update({
      where: {
        merchantId_date: {
          merchantId: tx.merchantId,
          date: today,
        },
      },
      data: {
        flaggedTxns: { decrement: 1 },
        successfulTxns: { increment: 1 },
      },
    })

    revalidatePath('/fraud')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
