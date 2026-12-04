'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function updateMerchantSettingsAction(
  merchantId: string,
  data: {
    fullName: string
    shopName: string
    phone: string
    language: string
    voiceAlert: boolean
    whatsappNumber: string
    reportTime: string
  }
) {
  try {
    const userProfile = await prisma.merchant.findUnique({
      where: { id: merchantId },
      select: { role: true },
    })

    if (userProfile?.role === 'ACCOUNTANT') {
      throw new Error('Accountants are not authorized to modify settings.')
    }

    // 1. Update Merchant settings
    await prisma.merchant.update({
      where: { id: merchantId },
      data: {
        fullName: data.fullName,
        phone: data.phone || null,
        language: data.language,
        voiceAlert: data.voiceAlert,
        whatsappNumber: data.whatsappNumber || null,
        reportTime: data.reportTime,
      },
    })

    // 2. Update primary store name
    const store = await prisma.store.findFirst({
      where: { merchantId },
      orderBy: { createdAt: 'asc' }, // Get oldest / primary store
    })

    if (store) {
      await prisma.store.update({
        where: { id: store.id },
        data: { name: data.shopName },
      })
    } else {
      // Fallback: Create primary store if none exists
      await prisma.store.create({
        data: {
          merchantId,
          name: data.shopName,
          upiId: `${data.phone || 'merchant'}@oksbi`,
          isActive: true,
        },
      })
    }

    // 3. Upsert WhatsApp schedule time sync
    await prisma.reportSchedule.upsert({
      where: { merchantId },
      update: {
        scheduledTime: data.reportTime,
        recipients: data.whatsappNumber ? [data.whatsappNumber] : [],
      },
      create: {
        merchantId,
        scheduledTime: data.reportTime,
        recipients: data.whatsappNumber ? [data.whatsappNumber] : [],
      },
    })

    // Create activity log
    await prisma.activityLog.create({
      data: {
        merchantId,
        action: 'SETTINGS_UPDATED',
        entityType: 'MERCHANT',
        entityId: merchantId,
        description: 'Successfully updated profile, voice parameters, and reporting hours.',
      },
    })

    revalidatePath('/settings')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
