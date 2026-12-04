import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { formatDate } from '@/lib/utils'
import { Smartphone, Wifi, WifiOff, CheckCircle, XCircle, AlertCircle } from 'lucide-react'

export const metadata = { title: 'Notification Status' }

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const merchant = await prisma.merchant.findUnique({ where: { supabaseUserId: user.id } })
  if (!merchant) redirect('/login')

  const devices = await prisma.notificationDevice.findMany({
    where: { merchantId: merchant.id },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { transactions: true } },
    },
  })

  const now = Date.now()

  function getDeviceStatus(device: typeof devices[0]) {
    if (!device.lastSeenAt) return 'never'
    const diffMs = now - new Date(device.lastSeenAt).getTime()
    if (diffMs < 5 * 60 * 1000) return 'online'
    if (diffMs < 60 * 60 * 1000) return 'idle'
    return 'offline'
  }

  const statusConfig = {
    online: { label: 'Online', color: 'text-emerald-500', bg: 'bg-emerald-500/10', dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]', icon: Wifi },
    idle: { label: 'Idle', color: 'text-yellow-500', bg: 'bg-yellow-500/10', dot: 'bg-yellow-500', icon: AlertCircle },
    offline: { label: 'Offline', color: 'text-red-500', bg: 'bg-red-500/10', dot: 'bg-red-500', icon: WifiOff },
    never: { label: 'Never Connected', color: 'text-gray-500', bg: 'bg-gray-500/10', dot: 'bg-gray-400', icon: XCircle },
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Notification Status</h1>
        <p className="text-[var(--muted-foreground)] text-sm mt-1">
          Monitor the connection status of your Android devices
        </p>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Devices', value: devices.length, icon: Smartphone, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'Online', value: devices.filter(d => getDeviceStatus(d) === 'online').length, icon: CheckCircle, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Idle / Inactive', value: devices.filter(d => getDeviceStatus(d) === 'idle').length, icon: AlertCircle, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
          { label: 'Offline', value: devices.filter(d => ['offline', 'never'].includes(getDeviceStatus(d))).length, icon: XCircle, color: 'text-red-500', bg: 'bg-red-500/10' },
        ].map(stat => (
          <div key={stat.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${stat.bg}`}>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <div>
              <p className="text-xl font-bold text-[var(--foreground)]">{stat.value}</p>
              <p className="text-xs text-[var(--muted-foreground)]">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Device list */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]">
        <div className="p-5 border-b border-[var(--border)]">
          <h2 className="font-semibold text-[var(--foreground)]">Registered Devices</h2>
        </div>

        {devices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-[var(--muted-foreground)]">
            <Smartphone className="w-14 h-14 mb-4 opacity-20" />
            <p className="font-semibold text-base">No devices registered</p>
            <p className="text-sm mt-1 text-center max-w-sm">
              Install the PayPulse Android app and sign in to start receiving payment notifications automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {devices.map(device => {
              const status = getDeviceStatus(device)
              const config = statusConfig[status]
              const StatusIcon = config.icon
              return (
                <div key={device.id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="relative flex-shrink-0">
                      <div className="w-12 h-12 rounded-xl bg-[var(--muted)] flex items-center justify-center">
                        <Smartphone className="w-6 h-6 text-[var(--muted-foreground)]" />
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[var(--card)] ${config.dot}`} />
                    </div>
                    <div>
                      <p className="font-semibold text-[var(--foreground)]">{device.name}</p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {device.deviceModel && (
                          <span className="text-xs text-[var(--muted-foreground)]">{device.deviceModel}</span>
                        )}
                        {device.androidVersion && (
                          <span className="text-xs text-[var(--muted-foreground)]">Android {device.androidVersion}</span>
                        )}
                        {device.appVersion && (
                          <span className="text-xs text-[var(--muted-foreground)]">App v{device.appVersion}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-[var(--muted-foreground)]">Transactions</p>
                      <p className="text-sm font-semibold text-[var(--foreground)]">{device._count.transactions}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-[var(--muted-foreground)]">Last seen</p>
                      <p className="text-sm font-medium text-[var(--foreground)]">
                        {device.lastSeenAt ? formatDate(device.lastSeenAt, 'relative') : 'Never'}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${config.bg} ${config.color}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {config.label}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Setup Guide */}
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-6">
        <h3 className="font-semibold text-[var(--foreground)] mb-2">How to connect your Android device</h3>
        <ol className="space-y-2 text-sm text-[var(--muted-foreground)] list-decimal list-inside">
          <li>Download the <strong className="text-[var(--foreground)]">PayPulse</strong> Android app from the Play Store</li>
          <li>Sign in with your PayPulse account credentials</li>
          <li>Grant notification access permission when prompted</li>
          <li>Keep the app running in the background — your device will appear here automatically</li>
        </ol>
      </div>
    </div>
  )
}
