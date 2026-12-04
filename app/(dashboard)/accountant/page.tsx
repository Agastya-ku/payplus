import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import AccountantClient from './AccountantClient'

export const metadata = { title: 'Accountant Portal' }

export default async function AccountantPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const merchant = await prisma.merchant.findUnique({
    where: { supabaseUserId: user.id }
  })
  if (!merchant) redirect('/login')

  return (
    <AccountantClient merchantId={merchant.id} />
  )
}
