import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const merchantId = searchParams.get('merchantId')
    const last = searchParams.get('last')

    if (!merchantId) {
      return NextResponse.json({ error: 'Missing merchantId' }, { status: 400 })
    }

    const where: any = {
      merchantId,
    }

    if (last) {
      where.createdAt = {
        gt: new Date(last),
      }
    }

    const newTransactions = await prisma.transaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    return NextResponse.json({
      success: true,
      newTransactions: newTransactions.map((t) => ({
        id: t.id,
        amount: Number(t.amount),
        senderName: t.senderName,
        senderUpiId: t.senderUpiId,
        upiRefId: t.upiRefId,
        app: t.app,
        status: t.status,
        isFlagged: t.isFlagged,
        paidAt: t.paidAt.toISOString(),
        createdAt: t.createdAt.toISOString(),
        rawNotification: t.rawNotification,
      })),
    })
  } catch (error: any) {
    console.error('Latest data polling error:', error)
    return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 })
  }
}
