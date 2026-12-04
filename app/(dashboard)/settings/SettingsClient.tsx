'use client'

import { useState } from 'react'
import { updateMerchantSettingsAction } from '@/lib/actions/settings.actions'
import { inviteAccountantAction, removeAccountantAction } from '@/lib/actions/accountant.actions'
import {
  User,
  Smartphone,
  CreditCard,
  UserCheck,
  Globe,
  Clock,
  Store,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
} from 'lucide-react'

interface DeviceItem {
  id: string
  name: string
  deviceModel: string | null
  isActive: boolean
  lastSeenAt: string | null
}

interface AccountantItem {
  id: string
  fullName: string
  email: string
  phone?: string | null
}

interface SettingsClientProps {
  merchant: {
    id: string
    fullName: string
    phone: string | null
    language: string
    voiceAlert: boolean
    whatsappNumber: string | null
    reportTime: string
    role: string
  }
  primaryStore: {
    name: string
  } | null
  subscription: {
    plan: string
    status: string
    currentPeriodEnd: string | null
  } | null
  accountants?: AccountantItem[]
  devices?: DeviceItem[]
}

export default function SettingsClient({
  merchant,
  primaryStore,
  subscription,
  accountants = [],
  devices = [],
}: SettingsClientProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'devices' | 'subscription' | 'accountant'>('profile')

  // Profile form state
  const [fullName, setFullName] = useState(merchant.fullName)
  const [shopName, setShopName] = useState(primaryStore?.name || '')
  const [phone, setPhone] = useState(merchant.phone || '')
  const [language, setLanguage] = useState(merchant.language)
  const [voiceAlert, setVoiceAlert] = useState(merchant.voiceAlert)
  const [whatsappNumber, setWhatsappNumber] = useState(merchant.whatsappNumber || '')
  const [reportTime, setReportTime] = useState(merchant.reportTime)

  const [isSaving, setIsSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Accountant form state
  const [accName, setAccName] = useState('')
  const [accEmail, setAccEmail] = useState('')
  const [accPhone, setAccPhone] = useState('')
  const [accList, setAccList] = useState<AccountantItem[]>(accountants)
  const [isInviting, setIsInviting] = useState(false)

  const activePlan = subscription?.plan || 'FREE'

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setStatusMsg(null)

    const res = await updateMerchantSettingsAction(merchant.id, {
      fullName,
      shopName,
      phone,
      language,
      voiceAlert,
      whatsappNumber,
      reportTime,
    })

    setIsSaving(false)
    if (res.success) {
      setStatusMsg({ type: 'success', text: 'Merchant profile updated successfully!' })
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'Failed to update settings.' })
    }
  }

  const handleInviteAccountant = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!accEmail || !accName) return
    setIsInviting(true)
    setStatusMsg(null)

    const res = await inviteAccountantAction(merchant.id, {
      fullName: accName,
      email: accEmail,
      phone: accPhone,
    })

    setIsInviting(false)
    if (res.success && res.accountantId) {
      setAccList(prev => [...prev, { id: res.accountantId!, fullName: accName, email: accEmail, phone: accPhone }])
      setAccName('')
      setAccEmail('')
      setAccPhone('')
      setStatusMsg({ type: 'success', text: 'Accountant access granted successfully!' })
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'Failed to invite accountant.' })
    }
  }

  const handleRemoveAccountant = async (id: string) => {
    const res = await removeAccountantAction(merchant.id, id)
    if (res.success) {
      setAccList(prev => prev.filter(a => a.id !== id))
      setStatusMsg({ type: 'success', text: 'Accountant access revoked.' })
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'Failed to revoke access.' })
    }
  }

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      {/* Title */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 32, fontWeight: 700, color: '#0F172A', letterSpacing: '-0.03em' }}>
          Settings
        </h1>
        <p style={{ fontSize: 15, color: '#64748B', marginTop: 4 }}>
          Manage your business profile, voice notifications, devices, billing, and accountant permissions.
        </p>
      </div>

      {/* Tabs Header */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid #E2E8F0',
          marginBottom: 28,
          overflowX: 'auto',
          paddingBottom: 2,
        }}
      >
        {[
          { id: 'profile', label: 'Merchant Profile', icon: User },
          { id: 'devices', label: 'Device Status', icon: Smartphone },
          { id: 'subscription', label: 'Subscription', icon: CreditCard },
          { id: 'accountant', label: 'Accountant Access', icon: UserCheck },
        ].map(t => {
          const Icon = t.icon
          const isActive = activeTab === t.id
          return (
            <button
              key={t.id}
              onClick={() => { setActiveTab(t.id as any); setStatusMsg(null) }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 18px',
                borderRadius: '8px 8px 0 0',
                border: 'none',
                borderBottom: isActive ? '2.5px solid #10B981' : '2.5px solid transparent',
                background: 'transparent',
                color: isActive ? '#10B981' : '#64748B',
                fontSize: 14,
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
              }}
            >
              <Icon size={16} />
              {t.label}
            </button>
          )
        })}
      </div>

      {statusMsg && (
        <div
          style={{
            padding: '14px 20px',
            borderRadius: 12,
            background: statusMsg.type === 'success' ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
            border: `1px solid ${statusMsg.type === 'success' ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)'}`,
            color: statusMsg.type === 'success' ? '#10B981' : '#EF4444',
            fontSize: 14,
            fontWeight: 600,
            marginBottom: 24,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {statusMsg.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          {statusMsg.text}
        </div>
      )}

      {/* TAB 1: MERCHANT PROFILE */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveSettings}>
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: 20,
              padding: 32,
              boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: 24,
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Business Name
                </label>
                <div style={{ position: 'relative' }}>
                  <Store size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94A3B8' }} />
                  <input
                    type="text"
                    value={shopName}
                    onChange={e => setShopName(e.target.value)}
                    style={{
                      width: '100%',
                      height: 44,
                      paddingLeft: 40,
                      paddingRight: 14,
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      fontSize: 14,
                    }}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Owner Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  style={{
                    width: '100%',
                    height: 44,
                    padding: '0 14px',
                    borderRadius: 10,
                    border: '1px solid #CBD5E1',
                    fontSize: 14,
                  }}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Phone Number
                </label>
                <div style={{ position: 'relative' }}>
                  <Smartphone size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94A3B8' }} />
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    style={{
                      width: '100%',
                      height: 44,
                      paddingLeft: 40,
                      paddingRight: 14,
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      fontSize: 14,
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Voice Announcement Language
                </label>
                <div style={{ position: 'relative' }}>
                  <Globe size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94A3B8' }} />
                  <select
                    value={language}
                    onChange={e => setLanguage(e.target.value)}
                    style={{
                      width: '100%',
                      height: 44,
                      paddingLeft: 40,
                      paddingRight: 14,
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      fontSize: 14,
                      background: '#fff',
                    }}
                  >
                    <option value="en-IN">English (India)</option>
                    <option value="hi-IN">Hindi (हिंदी)</option>
                    <option value="ta-IN">Tamil (தமிழ்)</option>
                    <option value="te-IN">Telugu (తెలుగు)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Daily Report Delivery Time
                </label>
                <div style={{ position: 'relative' }}>
                  <Clock size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94A3B8' }} />
                  <input
                    type="time"
                    value={reportTime}
                    onChange={e => setReportTime(e.target.value)}
                    style={{
                      width: '100%',
                      height: 44,
                      paddingLeft: 40,
                      paddingRight: 14,
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      fontSize: 14,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Voice Alerts
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={voiceAlert}
                    onChange={e => setVoiceAlert(e.target.checked)}
                    style={{ width: 20, height: 20, accentColor: '#10B981', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#0F172A' }}>
                    Announce payment receipts out loud
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  height: 44,
                  padding: '0 24px',
                  borderRadius: 10,
                  background: '#10B981',
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                {isSaving ? 'Saving...' : 'Save Merchant Profile'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: DEVICE STATUS */}
      {activeTab === 'devices' && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: 20,
            padding: 32,
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0F172A' }}>Connected Devices</h3>
            <p style={{ fontSize: 14, color: '#64748B', marginTop: 4 }}>
              Devices running the PayPulse Android listener app for real-time UPI interception.
            </p>
          </div>

          {devices.length === 0 ? (
            <div style={{ padding: '36px 20px', textAlign: 'center', background: '#F8FAFC', borderRadius: 12 }}>
              <Smartphone size={32} style={{ color: '#94A3B8', margin: '0 auto 12px' }} />
              <p style={{ fontSize: 15, fontWeight: 600, color: '#0F172A' }}>No Devices Connected Yet</p>
              <p style={{ fontSize: 13, color: '#64748B', marginTop: 4, maxWidth: 360, margin: '4px auto 16px' }}>
                Install the PayPulse Android app on your shop device and grant notification permissions to link automatically.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {devices.map(d => (
                <div
                  key={d.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 20px',
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    background: '#FAFAFA',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981' }}>
                      <Smartphone size={20} />
                    </div>
                    <div>
                      <p style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>{d.name}</p>
                      <p style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                        Model: {d.deviceModel || 'Android Device'} · Last Seen: {d.lastSeenAt ? new Date(d.lastSeenAt).toLocaleString() : 'Never'}
                      </p>
                    </div>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: d.isActive ? '#10B981' : '#F59E0B', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: d.isActive ? '#10B981' : '#F59E0B' }} />
                    {d.isActive ? 'Active' : 'Standby'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUBSCRIPTION */}
      {activeTab === 'subscription' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Active Plan Card */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: 20,
              padding: 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            }}
          >
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '.1em' }}>
                Current Active Plan
              </p>
              <h2 style={{ fontSize: 24, fontWeight: 800, color: '#0F172A', marginTop: 4 }}>
                {activePlan === 'PRO' ? 'Pro Plan (₹99/month)' : 'Free Plan (100 txns/month)'}
              </h2>
            </div>
            <span
              style={{
                padding: '6px 14px',
                borderRadius: 99,
                background: 'rgba(16,185,129,0.12)',
                color: '#10B981',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              ACTIVE
            </span>
          </div>

          {/* Two Plans Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* Free Plan */}
            <div
              style={{
                background: '#FFFFFF',
                border: activePlan === 'FREE' ? '2px solid #10B981' : '1px solid #E2E8F0',
                borderRadius: 20,
                padding: 28,
              }}
            >
              <h3 style={{ fontSize: 20, fontWeight: 700, color: '#0F172A' }}>Free Plan</h3>
              <p style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', marginTop: 8 }}>₹0</p>
              <ul style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: '#475569' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10B981" /> 100 transactions/month</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10B981" /> Single android device</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10B981" /> Basic dashboard</li>
              </ul>
            </div>

            {/* Pro Plan */}
            <div
              style={{
                background: '#FFFFFF',
                border: activePlan === 'PRO' ? '2px solid #10B981' : '1px solid #E2E8F0',
                borderRadius: 20,
                padding: 28,
                position: 'relative',
              }}
            >
              <span style={{ position: 'absolute', top: 20, right: 20, background: '#10B981', color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 99 }}>
                RECOMMENDED
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 700, color: '#0F172A' }}>Pro Plan</h3>
              <p style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', marginTop: 8 }}>₹99 <span style={{ fontSize: 14, color: '#64748B', fontWeight: 500 }}>/ month</span></p>
              <ul style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: '#475569' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10B981" /> Unlimited transactions</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10B981" /> Multi-store support</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10B981" /> WhatsApp automated reports</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10B981" /> Accountant access</li>
              </ul>
              {activePlan !== 'PRO' && (
                <button
                  style={{
                    width: '100%',
                    height: 42,
                    marginTop: 20,
                    borderRadius: 10,
                    background: '#10B981',
                    color: '#fff',
                    fontSize: 14,
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                  }}
                  onClick={() => alert('Razorpay Pro subscription payment gateway triggered!')}
                >
                  Upgrade to Pro ₹99
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ACCOUNTANT ACCESS */}
      {activeTab === 'accountant' && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: 20,
            padding: 32,
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0F172A' }}>Grant Accountant Access</h3>
            <p style={{ fontSize: 14, color: '#64748B', marginTop: 4 }}>
              Invite your tax consultant or bookkeeper to securely view reports and payment logs.
            </p>
          </div>

          <form onSubmit={handleInviteAccountant} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 12, marginBottom: 32, alignItems: 'flex-end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Accountant Name</label>
              <input
                type="text"
                value={accName}
                onChange={e => setAccName(e.target.value)}
                placeholder="Ramesh Kumar"
                style={{ width: '100%', height: 42, padding: '0 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14 }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Email Address</label>
              <input
                type="email"
                value={accEmail}
                onChange={e => setAccEmail(e.target.value)}
                placeholder="ramesh@taxconsult.in"
                style={{ width: '100%', height: 42, padding: '0 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14 }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Phone (Optional)</label>
              <input
                type="tel"
                value={accPhone}
                onChange={e => setAccPhone(e.target.value)}
                placeholder="+91 98765 00000"
                style={{ width: '100%', height: 42, padding: '0 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14 }}
              />
            </div>
            <button
              type="submit"
              disabled={isInviting}
              style={{
                height: 42,
                padding: '0 18px',
                borderRadius: 8,
                background: '#10B981',
                color: '#fff',
                fontSize: 14,
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Plus size={16} />
              {isInviting ? 'Inviting...' : 'Grant Access'}
            </button>
          </form>

          {/* Invited List */}
          <h4 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', marginBottom: 12 }}>Authorized Accountants</h4>
          {accList.length === 0 ? (
            <p style={{ fontSize: 14, color: '#94A3B8' }}>No accountants invited yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {accList.map(a => (
                <div
                  key={a.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    background: '#FAFAFA',
                  }}
                >
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>{a.fullName}</p>
                    <p style={{ fontSize: 12, color: '#64748B' }}>{a.email} {a.phone ? `· ${a.phone}` : ''}</p>
                  </div>
                  <button
                    onClick={() => handleRemoveAccountant(a.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#EF4444',
                      cursor: 'pointer',
                      padding: 6,
                      borderRadius: 6,
                    }}
                    title="Revoke access"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
