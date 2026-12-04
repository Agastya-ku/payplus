import { createClient, getUserWithTimeout } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import Sidebar from '@/components/layout/Sidebar'
import TopBar from '@/components/layout/TopBar'
import { prisma } from '@/lib/prisma'
import { DEMO_MERCHANT, DEMO_STORES } from '@/lib/db-fallback'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const hasDemoSession = cookieStore.has('payplus_demo_session')

  let merchant: { fullName: string; email: string; avatarUrl?: string | null; role?: string } | null = null
  let stores = DEMO_STORES.map(s => ({ id: s.id, name: s.name }))

  try {
    const supabase = await createClient()
    const user = await getUserWithTimeout(supabase)

    if (user) {
      merchant = await prisma.merchant.findUnique({
        where: { supabaseUserId: user.id },
        select: {
          fullName: true,
          email: true,
          avatarUrl: true,
          role: true,
        },
      })
    }

    if (!merchant && (hasDemoSession || !user)) {
      merchant = await prisma.merchant.findFirst({
        where: { email: 'demo@payplus.in' },
        select: {
          fullName: true,
          email: true,
          avatarUrl: true,
          role: true,
        },
      })
    }

    if (merchant) {
      const dbMerchant = await prisma.merchant.findFirst({ where: { email: merchant.email } })
      if (dbMerchant) {
        const dbStores = await prisma.store.findMany({
          where: { merchantId: dbMerchant.id },
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        })
        if (dbStores.length > 0) stores = dbStores
      }
    }
  } catch (error) {
    console.warn('⚠️ Database unreachable, utilizing PayPlus demo context:', error)
  }

  // Final fallback to DEMO_MERCHANT if database is offline or unseeded
  if (!merchant) {
    merchant = {
      fullName: DEMO_MERCHANT.fullName,
      email: DEMO_MERCHANT.email,
      avatarUrl: null,
      role: 'MERCHANT',
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        height: '100dvh',
        overflow: 'hidden',
        background: '#F8FAFC',
      }}
    >
      {/* Dark sidebar */}
      <Sidebar merchant={merchant} />

      {/* Main column: topbar + scrollable content */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          overflow: 'hidden',
        }}
      >
        <TopBar merchant={merchant} stores={stores} />

        {/* White workspace */}
        <main
          style={{
            flex: 1,
            overflowY: 'auto',
            background: '#FFFFFF',
          }}
        >
          <div
            style={{
              maxWidth: 960,
              margin: '0 auto',
              padding: '48px 40px 80px',
            }}
            className="pp-main-pad"
          >
            {children}
          </div>
        </main>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .pp-main-pad {
            padding: 80px 20px 60px !important;
          }
        }
        @media (max-width: 480px) {
          .pp-main-pad {
            padding: 76px 16px 60px !important;
          }
        }
      `}</style>
    </div>
  )
}
