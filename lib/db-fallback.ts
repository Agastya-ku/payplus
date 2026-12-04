// Safe Database Fallback Helper for PayPlus
// Prevents P1001 database connection errors from crashing the app

export const DEMO_MERCHANT = {
  id: 'demo-merchant-001',
  fullName: 'Agastya Sharma',
  email: 'demo@payplus.in',
  phone: '+91 98765 43210',
  language: 'hi-IN',
  voiceAlert: true,
  whatsappNumber: '+91 98765 43210',
  reportTime: '21:30',
  avatarUrl: null,
  role: 'MERCHANT',
  subscription: {
    plan: 'PROFESSIONAL',
    status: 'ACTIVE',
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  },
}

export const DEMO_STORES = [
  { id: 'store-1', name: 'Agastya General Store', upiId: '9876543210@paytm', upiPhone: '+91 98765 43210', category: 'Retail', isActive: true, revenue: 14850, txCount: 24, devicesCount: 1 },
  { id: 'store-2', name: 'PayPlus Cafe Branch 2', upiId: '9876543210@ybl', upiPhone: '+91 98765 43210', category: 'Food & Beverage', isActive: true, revenue: 8900, txCount: 16, devicesCount: 1 },
]

export const DEMO_TRANSACTIONS = [
  {
    id: 'tx-1',
    amount: 350.00,
    senderName: 'Rahul Verma',
    senderUpiId: 'rahul@okicici',
    upiRefId: 'UPI/421590123456',
    app: 'PhonePe',
    status: 'SUCCESS',
    isFlagged: false,
    paidAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    rawNotification: null,
    storeId: 'store-1',
  },
  {
    id: 'tx-2',
    amount: 120.00,
    senderName: 'Priya Singh',
    senderUpiId: 'priya@okhdfcbank',
    upiRefId: 'UPI/421590123457',
    app: 'GPay',
    status: 'SUCCESS',
    isFlagged: false,
    paidAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    rawNotification: null,
    storeId: 'store-1',
  },
  {
    id: 'tx-3',
    amount: 850.00,
    senderName: 'Karan Patel',
    senderUpiId: 'karan@paytm',
    upiRefId: 'UPI/421590123458',
    app: 'Paytm',
    status: 'SUCCESS',
    isFlagged: false,
    paidAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    rawNotification: null,
    storeId: 'store-1',
  },
  {
    id: 'tx-4',
    amount: 45.00,
    senderName: 'Sunil Kumar',
    senderUpiId: 'sunil@upi',
    upiRefId: 'UPI/421590123459',
    app: 'BHIM',
    status: 'SUCCESS',
    isFlagged: false,
    paidAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    rawNotification: null,
    storeId: 'store-1',
  },
  {
    id: 'tx-5',
    amount: 1500.00,
    senderName: 'Anita Roy',
    senderUpiId: 'anita@axisbank',
    upiRefId: 'UPI/421590123460',
    app: 'GPay',
    status: 'SUCCESS',
    isFlagged: false,
    paidAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
    rawNotification: null,
    storeId: 'store-1',
  },
]

export const DEMO_DEVICES = [
  {
    id: 'dev-1',
    name: 'Samsung Galaxy A53 (Counter 1)',
    deviceModel: 'SM-A536B',
    isActive: true,
    lastSeenAt: new Date().toISOString(),
  },
]

export async function safeDbQuery<T>(queryFn: () => Promise<T>, fallbackValue: T): Promise<T> {
  try {
    return await queryFn()
  } catch (error) {
    console.warn('⚠️ Database query unreachable, using safe fallback context:', error)
    return fallbackValue
  }
}
