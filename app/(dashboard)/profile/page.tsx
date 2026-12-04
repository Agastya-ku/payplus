import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { User, Store, Phone, Mail, Hash } from 'lucide-react'

export const metadata = { title: 'Profile' }

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const merchant = await prisma.merchant.findUnique({
    where: { supabaseUserId: user.id },
    include: { stores: { take: 1 } },
  })
  if (!merchant) redirect('/login')

  const store = merchant.stores[0] || null
  const initials = merchant.fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Profile</h1>
        <p className="text-[var(--muted-foreground)] text-sm mt-1">Manage your account and business information</p>
      </div>

      {/* Avatar */}
      <div className="flex items-center gap-5">
        <div className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
          {initials}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[var(--foreground)]">{merchant.fullName}</h2>
          <p className="text-sm text-[var(--muted-foreground)]">{merchant.email}</p>
          <span className={`inline-flex items-center mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
            merchant.isVerified ? 'bg-emerald-500/10 text-emerald-500' : 'bg-yellow-500/10 text-yellow-500'
          }`}>
            {merchant.isVerified ? '✓ Verified' : '⚠ Unverified'}
          </span>
        </div>
      </div>

      {/* Personal Info */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
        <h3 className="font-semibold text-[var(--foreground)] mb-5 flex items-center gap-2">
          <User className="w-4 h-4 text-emerald-500" />
          Personal Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: 'Full Name', value: merchant.fullName, icon: User },
            { label: 'Email Address', value: merchant.email, icon: Mail },
            { label: 'Phone Number', value: merchant.phone || '—', icon: Phone },
            { label: 'Account ID', value: merchant.id.slice(0, 16) + '...', icon: Hash },
          ].map(field => (
            <div key={field.label} className="flex items-start gap-3 p-3 rounded-lg bg-[var(--background)]">
              <field.icon className="w-4 h-4 text-[var(--muted-foreground)] mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-[var(--muted-foreground)]">{field.label}</p>
                <p className="text-sm font-medium text-[var(--foreground)] mt-0.5">{field.value}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-[var(--border)]">
          <button className="px-4 py-2 text-sm rounded-lg border border-[var(--border)] hover:bg-[var(--accent)] transition-colors text-[var(--foreground)]">
            Edit Profile
          </button>
        </div>
      </div>

      {/* Store Info */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
        <h3 className="font-semibold text-[var(--foreground)] mb-5 flex items-center gap-2">
          <Store className="w-4 h-4 text-emerald-500" />
          Store Information
        </h3>
        {store ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Store Name', value: store.name },
              { label: 'UPI ID', value: store.upiId },
              { label: 'Category', value: store.category || '—' },
              { label: 'City', value: store.city || '—' },
              { label: 'State', value: store.state || '—' },
              { label: 'GST Number', value: store.gstNumber || '—' },
            ].map(field => (
              <div key={field.label} className="p-3 rounded-lg bg-[var(--background)]">
                <p className="text-xs text-[var(--muted-foreground)]">{field.label}</p>
                <p className="text-sm font-medium text-[var(--foreground)] mt-0.5">{field.value}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-[var(--muted-foreground)]">
            <Store className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">No store configured</p>
            <button className="mt-3 px-4 py-2 text-sm rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors">
              Add Store Details
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
