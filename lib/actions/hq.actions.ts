'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function createBranchAction(
  merchantId: string,
  data: {
    name: string
    upiId: string
    upiPhone?: string
    category?: string
    address?: string
    city?: string
    state?: string
    pincode?: string
    gstNumber?: string
  }
) {
  try {
    const userProfile = await prisma.merchant.findUnique({
      where: { id: merchantId },
      select: { role: true },
    })

    if (userProfile?.role === 'ACCOUNTANT') {
      throw new Error('Accountants are not authorized to create branch stores.')
    }

    const store = await prisma.store.create({
      data: {
        merchantId,
        name: data.name,
        upiId: data.upiId,
        upiPhone: data.upiPhone || null,
        category: data.category || null,
        address: data.address || null,
        city: data.city || null,
        state: data.state || null,
        pincode: data.pincode || null,
        gstNumber: data.gstNumber || null,
        isActive: true,
      },
    })

    // Log the branch creation
    await prisma.activityLog.create({
      data: {
        merchantId,
        action: 'STORE_CREATED',
        entityType: 'STORE',
        entityId: store.id,
        description: `Owner created a new store branch: ${data.name}.`,
      },
    })

    revalidatePath('/hq')
    return { success: true, storeId: store.id }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

