import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import FraudClient from './FraudClient'

export const metadata = {
  title: 'Fraud Detection Center',
}

export default async function FraudPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const merchant = await prisma.merchant.findUnique({
    where: { supabaseUserId: user.id },
  })

  if (!merchant) redirect('/login')

  // Fetch flagged transactions for review
  const flagged = await prisma.transaction.findMany({
    where: {
      merchantId: merchant.id,
      isFlagged: true,
    },
    orderBy: { paidAt: 'desc' },
  })

  const serializedFlagged = flagged.map((tx) => ({
    id: tx.id,
    amount: Number(tx.amount),
    senderName: tx.senderName,
    upiRefId: tx.upiRefId,
    app: tx.app,
    fraudScore: tx.fraudScore || 0,
    fraudReason: tx.fraudReason,
    paidAt: tx.paidAt.toISOString(),
  }))

  return (
    <FraudClient
      flaggedTransactions={serializedFlagged}
      merchantId={merchant.id}
    />
  )
}
