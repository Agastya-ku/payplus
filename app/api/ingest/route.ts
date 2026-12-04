import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { prisma } from '@/lib/prisma'
import { analyzeTransactionFraud } from '@/lib/fraud'
import { verifyUsageLimits } from '@/lib/razorpay'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const merchant = await prisma.merchant.findUnique({
      where: { supabaseUserId: user.id },
    })
    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 })
    }

    const body = await req.json()
    const {
      amount,
      senderName,
      senderUpiId,
      senderPhone,
      upiRefId,
      receiverUpiId,
      bankName,
      app,
      description,
      rawNotification,
      paidAt,
      deviceId,
      deviceModel,
      packageName,
      isSuspicious,
    } = body

    // 0. Verify Ingestion usage limits (SaaS limits check)
    const limitCheck = await verifyUsageLimits(merchant.id)
    if (!limitCheck.allowed) {
      return NextResponse.json({ error: limitCheck.reason }, { status: 403 })
    }

    // 1. Create or update the device record
    if (deviceId) {
      await prisma.notificationDevice.upsert({
        where: { id: deviceId },
        update: { 
          lastSeenAt: new Date(),
          deviceModel: deviceModel || null,
        },
        create: {
          id: deviceId,
          merchantId: merchant.id,
          name: deviceModel || 'Android Device',
          deviceModel: deviceModel || null,
          isActive: true,
          lastSeenAt: new Date(),
        },
      })
    }

    // 2. Execute server-side fraud checks
    const parsedPaidAt = new Date(paidAt || Date.now())
    const fraudAnalysis = await analyzeTransactionFraud(
      merchant.id,
      deviceId || null,
      Number(amount),
      senderName || null,
      upiRefId || null,
      packageName || '',
      rawNotification || null,
      parsedPaidAt
    )

    // Merge device suspicious flag with server-side analysis
    const isFlagged = fraudAnalysis.isFlagged || !!isSuspicious
    const finalReason = [
      isSuspicious ? `Suspicious source package client-side: ${packageName}` : null,
      fraudAnalysis.fraudReason,
    ].filter(Boolean).join('; ') || null

    // 3. Insert transaction
    const transaction = await prisma.transaction.create({
      data: {
        merchantId: merchant.id,
        deviceId,
        amount: Number(amount),
        senderName,
        senderUpiId,
        senderPhone,
        upiRefId,
        receiverUpiId,
        bankName,
        app,
        description,
        rawNotification,
        paidAt: parsedPaidAt,
        isFlagged,
        fraudScore: fraudAnalysis.fraudScore,
        fraudReason: finalReason,
      },
    })

    // 4. Update daily summary
    const txDate = new Date(paidAt || Date.now())
    const today = new Date(txDate.getFullYear(), txDate.getMonth(), txDate.getDate())
    
    await prisma.dailySummary.upsert({
      where: {
        merchantId_date: {
          merchantId: merchant.id,
          date: today,
        },
      },
      update: {
        totalTransactions: { increment: 1 },
        successfulTxns: { increment: isFlagged ? 0 : 1 },
        flaggedTxns: { increment: isFlagged ? 1 : 0 },
        totalAmount: { increment: Number(amount) },
      },
      create: {
        merchantId: merchant.id,
        date: today,
        totalTransactions: 1,
        successfulTxns: isFlagged ? 0 : 1,
        flaggedTxns: isFlagged ? 1 : 0,
        totalAmount: Number(amount),
        averageAmount: Number(amount),
        highestAmount: Number(amount),
      },
    })

    // Create activity log
    await prisma.activityLog.create({
      data: {
        merchantId: merchant.id,
        action: 'TRANSACTION_RECEIVED',
        entityType: 'TRANSACTION',
        entityId: transaction.id,
        description: `Successfully ingested payment of ₹${amount} via ${app || 'UPI'}`,
        metadata: {
          amount,
          app,
          isSuspicious,
          packageName,
        },
      },
    })

    return NextResponse.json({ success: true, transactionId: transaction.id })
  } catch (error: any) {
    console.error('Ingestion error:', error)
    return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 })
  }
}
