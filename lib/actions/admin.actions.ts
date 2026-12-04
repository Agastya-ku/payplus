'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function createTicketAction(
  merchantId: string,
  data: {
    subject: string
    description: string
    priority: string
  }
) {
  try {
    const ticket = await prisma.supportTicket.create({
      data: {
        merchantId,
        subject: data.subject,
        description: data.description,
        priority: data.priority,
        status: 'OPEN',
      },
    })

    // Log ticket creation
    await prisma.activityLog.create({
      data: {
        merchantId,
        action: 'TICKET_CREATED',
        entityType: 'SUPPORT_TICKET',
        entityId: ticket.id,
        description: `Merchant opened support ticket: "${data.subject}"`,
      },
    })

    revalidatePath('/admin')
    revalidatePath('/dashboard')
    return { success: true, ticketId: ticket.id }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function resolveTicketAction(adminSupabaseId: string, ticketId: string) {
  try {
    // Verify user is admin
    const adminUser = await prisma.merchant.findUnique({
      where: { supabaseUserId: adminSupabaseId },
    })

    if (!adminUser || adminUser.role !== 'ADMIN') {
      throw new Error('Unauthorized. Admin privilege required.')
    }

    const updated = await prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status: 'RESOLVED' },
    })

    // Log resolution
    await prisma.activityLog.create({
      data: {
        merchantId: updated.merchantId,
        action: 'TICKET_RESOLVED',
        entityType: 'SUPPORT_TICKET',
        entityId: updated.id,
        description: `Support solved ticket ID: ${updated.id}`,
      },
    })

    revalidatePath('/admin')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
