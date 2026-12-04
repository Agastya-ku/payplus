'use client'

import { useState } from 'react'
import {
  UserPlus,
  Shield,
  Download,
  X,
  Mail,
  UserCheck,
  CheckCircle,
} from 'lucide-react'
import Badge from '@/components/ui/Badge'

interface AccountantClientProps {
  merchantId: string
}

interface InvitedAccountant {
  id: string
  name: string
  email: string
  status: 'Active' | 'Pending'
  permissions: 'Full' | 'Reports Only'
}

export default function AccountantClient({ merchantId }: AccountantClientProps) {
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [accountants, setAccountants] = useState<InvitedAccountant[]>([
    {
      id: 'acc-1',
      name: 'Rohan Mehta & Co.',
      email: 'rohan@mehtatax.in',
      status: 'Active',
      permissions: 'Reports Only',
    },
    {
      id: 'acc-2',
      name: 'Priya Patel',
      email: 'priya.patel@chartered.in',
      status: 'Pending',
      permissions: 'Reports Only',
    },
  ])

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail || !inviteName) return

    setAccountants([
      ...accountants,
      {
        id: `acc-${Date.now()}`,
        name: inviteName,
        email: inviteEmail,
        status: 'Pending',
        permissions: 'Reports Only',
      },
    ])

    setInviteEmail('')
    setInviteName('')
    setShowInviteModal(false)
  }

  const handleDownloadAllReports = () => {
    const csvContent = [
      ['Date', 'Report Type', 'Earnings', 'Status'],
      ['2026-06-29', 'Daily Summary', '₹24,500.00', 'Verified'],
      ['2026-06-28', 'Daily Summary', '₹18,200.00', 'Verified'],
      ['2026-06-27', 'Daily Summary', '₹32,100.00', 'Verified'],
    ].map(r => r.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.setAttribute('download', 'PayPulse_Accountant_Package.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="pp-h1" style={{ color: '#0F172A' }}>Accountant</h1>
          <p className="pp-body" style={{ marginTop: 6, color: '#64748B' }}>
            Give your tax professional direct access to reconciled daily earnings.
          </p>
        </div>

        <button
          onClick={() => setShowInviteModal(true)}
          className="pp-btn pp-btn-primary"
          aria-label="Invite Accountant"
        >
          <UserPlus size={18} />
          Invite Accountant
        </button>
      </div>

      {/* Accountant Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {accountants.map(acc => (
          <div
            key={acc.id}
            className="pp-card-flat"
            style={{
              padding: '28px',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: '220px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'rgba(16,185,129,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#10B981',
                    }}
                  >
                    <UserCheck size={20} />
                  </div>
                  <div>
                    <h3 className="pp-h3">{acc.name}</h3>
                    <span className="pp-sm" style={{ color: '#94A3B8' }}>{acc.email}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
                <Badge variant={acc.status === 'Active' ? 'success' : 'warning'} dot>
                  {acc.status}
                </Badge>
                <Badge variant="emerald" dot>
                  {acc.permissions}
                </Badge>
              </div>
            </div>

            <div
              className="flex items-center justify-between pt-4"
              style={{ borderTop: '1px solid #F1F5F9', marginTop: 24 }}
            >
              <button
                onClick={handleDownloadAllReports}
                className="pp-btn pp-btn-ghost pp-btn-sm"
                aria-label={`Download reports for ${acc.name}`}
              >
                <Download size={14} />
                Download Reports
              </button>

              <button
                onClick={() => setAccountants(accountants.filter(a => a.id !== acc.id))}
                className="pp-btn pp-btn-ghost pp-btn-sm"
                style={{ color: '#EF4444' }}
                aria-label={`Remove access for ${acc.name}`}
              >
                Revoke Access
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div
          className="pp-overlay"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
        >
          <form
            onSubmit={handleInvite}
            className="pp-card-flat"
            style={{
              background: '#FFFFFF',
              width: '100%',
              maxWidth: '480px',
              padding: '32px',
              position: 'relative',
              animation: 'pp-fade-up 0.2s ease',
            }}
          >
            <button
              type="button"
              onClick={() => setShowInviteModal(false)}
              style={{ position: 'absolute', top: 20, right: 20, border: 'none', background: 'transparent', cursor: 'pointer', color: '#94A3B8' }}
              aria-label="Close invite modal"
            >
              <X size={20} />
            </button>

            <h3 className="pp-h2" style={{ marginBottom: 4 }}>Invite Accountant</h3>
            <p className="pp-sm" style={{ color: '#94A3B8', marginBottom: 24 }}>
              Enter your professional's details to securely share CSV reports.
            </p>

            <div className="space-y-4" style={{ marginBottom: 28 }}>
              <div>
                <label className="pp-label" htmlFor="acc-name">Accountant / Firm Name</label>
                <input
                  id="acc-name"
                  type="text"
                  placeholder="e.g. Sharma Tax Advisory"
                  value={inviteName}
                  onChange={e => setInviteName(e.target.value)}
                  className="pp-input"
                  required
                />
              </div>

              <div>
                <label className="pp-label" htmlFor="acc-email">Email Address</label>
                <input
                  id="acc-email"
                  type="email"
                  placeholder="name@firm.com"
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  className="pp-input"
                  required
                />
              </div>

              <div>
                <label className="pp-label">Assigned Permissions</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Badge variant="emerald" dot>Reports Only (Read-Only)</Badge>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="pp-btn pp-btn-secondary"
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="pp-btn pp-btn-primary"
                style={{ flex: 1 }}
              >
                Send Invitation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
