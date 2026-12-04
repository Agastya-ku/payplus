import { prisma } from './prisma'

export interface FraudAnalysisResult {
  isFlagged: boolean
  fraudScore: number
  fraudReason: string | null
}

const OFFICIAL_PACKAGES = new Set([
  'com.google.android.apps.nbu.paisa.user', // GPay
  'com.phonepe.app',                       // PhonePe
  'net.one97.paytm',                       // Paytm
  'in.org.npci.upiapp',                     // BHIM
])

export async function analyzeTransactionFraud(
  merchantId: string,
  deviceId: string | null,
  amount: number,
  senderName: string | null,
  upiRefId: string | null,
  packageName: string,
  rawNotification: string | null,
  paidAt: Date
): Promise<FraudAnalysisResult> {
  let score = 0
  const reasons: string[] = []

  const now = new Date()

  // 1. Check for Duplicate Transactions (Exact UPI Reference ID replay)
  if (upiRefId) {
    const existingRef = await prisma.transaction.findUnique({
      where: { upiRefId },
    })
    if (existingRef) {
      score += 100
      reasons.push('Duplicate UPI Reference ID (Replay Attack)')
    }
  }

  // 2. Check for Notification Replay (Exact notification text matches within 24 hours)
  if (rawNotification) {
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const duplicateText = await prisma.transaction.findFirst({
      where: {
        merchantId,
        rawNotification,
        createdAt: { gte: twentyFourHoursAgo },
      },
    })
    if (duplicateText) {
      score += 90
      reasons.push('Exact Notification Content Replay')
    }
  }

  // 3. Fake Package Name Detection
  const isSms = packageName.includes('sms') || packageName.includes('mms') || packageName.includes('messaging') || packageName.includes('telephony')
  if (!OFFICIAL_PACKAGES.has(packageName) && !isSms) {
    score += 80
    reasons.push(`Unrecognized Ingestion App (Fake Package: ${packageName})`)
  }

  // 4. Modified Notification Format Validation
  if (rawNotification) {
    const lowerText = rawNotification.toLowerCase()
    let matchesPattern = false

    if (packageName.includes('paisa')) { // GPay
      matchesPattern = lowerText.includes('received') || lowerText.includes('credited') || lowerText.includes('rs') || lowerText.includes('₹')
    } else if (packageName.includes('phonepe')) { // PhonePe
      matchesPattern = lowerText.includes('received') || lowerText.includes('credited') || lowerText.includes('₹')
    } else if (packageName.includes('paytm')) { // Paytm
      matchesPattern = lowerText.includes('received') || lowerText.includes('credited') || lowerText.includes('paytm') || lowerText.includes('₹')
    } else {
      matchesPattern = true // Unknown or SMS apps have diverse patterns
    }

    if (!matchesPattern) {
      score += 40
      reasons.push('Modified / Malformed Notification Text Format')
    }
  }

  // 5. Impossible Transaction Timing
  const timeDifferenceMs = Math.abs(now.getTime() - paidAt.getTime())
  if (paidAt.getTime() > now.getTime() + 60 * 1000) { // Future check (> 1 min tolerance)
    score += 70
    reasons.push('Impossible Transaction Time (Timestamp is in the future)')
  } else if (timeDifferenceMs > 2 * 60 * 60 * 1000) { // Older than 2 hours check
    score += 30
    reasons.push('Stale Transaction Ingestion (> 2 hours delay)')
  }

  // 6. Rapid Velocity Notifications (Rate Limit: > 5 txns in 10s from same device)
  if (deviceId) {
    const tenSecondsAgo = new Date(now.getTime() - 10 * 1000)
    const recentTxnsCount = await prisma.transaction.count({
      where: {
        deviceId,
        createdAt: { gte: tenSecondsAgo },
      },
    })
    if (recentTxnsCount >= 5) {
      score += 90
      reasons.push('High-Frequency Transaction Flooding (Rate Limit Exceeded)')
    }
  }

  // 7. Repeated Amount Abuse (Velocity: same amount and payer > 5 times in 1 min)
  if (senderName && amount > 0) {
    const oneMinuteAgo = new Date(now.getTime() - 60 * 1000)
    const repeatedAmountCount = await prisma.transaction.count({
      where: {
        merchantId,
        senderName,
        amount,
        createdAt: { gte: oneMinuteAgo },
      },
    })
    if (repeatedAmountCount >= 5) {
      score += 60
      reasons.push('Repeated Amount Velocity Abuse (Potential Phishing Test)')
    }
  }

  // Cap score at 100
  const finalScore = Math.min(score, 100)
  const isFlagged = finalScore >= 50

  return {
    isFlagged,
    fraudScore: finalScore,
    fraudReason: reasons.length > 0 ? reasons.join('; ') : null,
  }
}
