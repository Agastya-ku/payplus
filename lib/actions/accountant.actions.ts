'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function inviteAccountantAction(
  merchantId: string,
  data: {
    email: string
    fullName: string
    phone?: string
  }
) {
  try {
    // Check if email already registered
    const existing = await prisma.merchant.findUnique({
      where: { email: data.email },
    })

    if (existing) {
      throw new Error('This email is already registered on PayPlus.')
    }

    // Create Accountant profile linked to this Merchant
    // Note: We use a random mock supabaseUserId since they will link via sign-in trigger
    const tempUserId = `acc_sb_${Math.random().toString(36).slice(-8)}`
    
    const accountant = await prisma.merchant.create({
      data: {
        supabaseUserId: tempUserId,
        email: data.email,
        fullName: data.fullName,
        phone: data.phone || null,
        role: 'ACCOUNTANT',
        parentMerchantId: merchantId,
        isVerified: true,
      },
    })

    // Log the invitation action
    await prisma.activityLog.create({
      data: {
        merchantId,
        action: 'ACCOUNTANT_INVITED',
        entityType: 'MERCHANT',
        entityId: accountant.id,
        description: `Owner invited accountant ${data.fullName} (${data.email}).`,
      },
    })

    revalidatePath('/settings')
    return { success: true, accountantId: accountant.id }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function removeAccountantAction(merchantId: string, accountantId: string) {
  try {
    const accountant = await prisma.merchant.findFirst({
      where: {
        id: accountantId,
        parentMerchantId: merchantId,
      },
    })

    if (!accountant) {
      throw new Error('Accountant not found or not invited by you.')
    }

    await prisma.merchant.delete({
      where: { id: accountantId },
    })

    // Log deletion
    await prisma.activityLog.create({
      data: {
        merchantId,
        action: 'ACCOUNTANT_REMOVED',
        entityType: 'MERCHANT',
        entityId: accountantId,
        description: `Owner removed accountant access for ${accountant.fullName}.`,
      },
    })

    revalidatePath('/settings')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
