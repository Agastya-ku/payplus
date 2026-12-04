import { PrismaClient, SubscriptionPlan } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding PayPlus production database...')

  // Create primary demo merchant
  const merchant = await prisma.merchant.upsert({
    where: { email: 'demo@payplus.in' },
    update: {},
    create: {
      supabaseUserId: 'demo-supabase-user-001',
      email: 'demo@payplus.in',
      fullName: 'Agastya Sharma',
      phone: '+91 98765 43210',
      voiceAlert: true,
      language: 'hi-IN',
      isVerified: true,
      reportTime: '21:30',
      subscription: {
        create: {
          plan: SubscriptionPlan.PROFESSIONAL,
          transactionLimit: 999999,
          deviceLimit: 5,
        },
      },
    },
  })

  // Create default store
  const store = await prisma.store.upsert({
    where: { id: 'store-demo-001' },
    update: {},
    create: {
      id: 'store-demo-001',
      merchantId: merchant.id,
      name: 'Agastya General Store',
      upiId: '9876543210@paytm',
      upiPhone: '+91 98765 43210',
      city: 'Mumbai',
      state: 'Maharashtra',
    },
  })

  // Create device
  const device = await prisma.notificationDevice.upsert({
    where: { fcmToken: 'demo-fcm-token-001' },
    update: {},
    create: {
      merchantId: merchant.id,
      storeId: store.id,
      name: 'Samsung Galaxy A53 (Counter 1)',
      fcmToken: 'demo-fcm-token-001',
      deviceModel: 'SM-A536B',
      androidVersion: '14',
      appVersion: '1.0.0',
      isActive: true,
      lastSeenAt: new Date(),
    },
  })

  // Sample transactions
  const sampleTxns = [
    { amount: 350.00, app: 'PhonePe', sender: 'Rahul Verma', ref: 'UPI/421590123456' },
    { amount: 120.00, app: 'GPay', sender: 'Priya Singh', ref: 'UPI/421590123457' },
    { amount: 850.00, app: 'Paytm', sender: 'Karan Patel', ref: 'UPI/421590123458' },
    { amount: 45.00, app: 'BHIM', sender: 'Sunil Kumar', ref: 'UPI/421590123459' },
    { amount: 1500.00, app: 'GPay', sender: 'Anita Roy', ref: 'UPI/421590123460' },
  ]

  for (const t of sampleTxns) {
    await prisma.transaction.create({
      data: {
        merchantId: merchant.id,
        storeId: store.id,
        deviceId: device.id,
        amount: t.amount,
        app: t.app,
        senderName: t.sender,
        upiRefId: t.ref,
        paidAt: new Date(),
        status: 'SUCCESS',
        isFlagged: false,
      },
    })
  }

  console.log('✅ PayPlus database seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
