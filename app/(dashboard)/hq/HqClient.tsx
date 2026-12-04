'use client'

import { useState } from 'react'
import { formatCurrency } from '@/lib/utils'
import { Store, CheckCircle, AlertTriangle, ArrowRight, Sparkles } from 'lucide-react'
import Badge from '@/components/ui/Badge'

interface BranchStore {
  id: string
  name: string
  upiId: string
  category: string | null
  isActive: boolean
  revenue: number
  txCount: number
  devicesCount: number
}

interface HqClientProps {
  initialStores: BranchStore[]
  merchantId: string
}

export default function HqClient({ initialStores }: HqClientProps) {
  const [stores, setStores] = useState<BranchStore[]>(initialStores)
  const [activeStoreId, setActiveStoreId] = useState<string | null>(initialStores[0]?.id || null)

  const handleSwitchStore = (storeId: string) => {
    setActiveStoreId(storeId)
    // Display feedback or save to localStorage/cookie if required
  }

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="pp-h1" style={{ color: '#0F172A' }}>Stores</h1>
          <p className="pp-body" style={{ marginTop: 6, color: '#64748B' }}>
            Overview of your active business branches and outlets.
          </p>
        </div>
      </div>

      {/* Stores Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {stores.map(store => {
          const isActive = store.id === activeStoreId
          return (
            <div
              key={store.id}
              className="pp-card-flat"
              style={{
                padding: '28px',
                background: '#FFFFFF',
                border: `1.5px solid ${isActive ? '#10B981' : '#E2E8F0'}`,
                position: 'relative',
              }}
            >
              {isActive && (
                <span
                  style={{
                    position: 'absolute',
                    top: 16,
                    right: 16,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Badge variant="emerald" dot>Active Console</Badge>
                </span>
              )}

              {/* Title */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: isActive ? 'rgba(16,185,129,0.08)' : '#F8FAFC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isActive ? '#10B981' : '#64748B',
                  }}
                >
                  <Store size={20} />
                </div>
                <div>
                  <h3 className="pp-h3">{store.name}</h3>
                  <span className="pp-sm" style={{ color: '#94A3B8' }}>{store.upiId || 'No UPI ID'}</span>
                </div>
              </div>

              {/* Earnings & Transactions Row */}
              <div className="grid grid-cols-2 gap-4" style={{ marginBottom: 28 }}>
                <div>
                  <span className="pp-xs">Today's Earnings</span>
                  <p className="pp-num" style={{ fontSize: '1.5rem', marginTop: 4, color: '#10B981' }}>
                    {formatCurrency(store.revenue)}
                  </p>
                </div>
                <div>
                  <span className="pp-xs">Transactions</span>
                  <p className="pp-num" style={{ fontSize: '1.5rem', marginTop: 4, color: '#0F172A' }}>
                    {store.txCount}
                  </p>
                </div>
              </div>

              {/* Bottom Row: Status + Switch Button */}
              <div
                className="flex items-center justify-between pt-4"
                style={{ borderTop: '1px solid #F1F5F9' }}
              >
                <div className="flex items-center gap-2">
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: store.isActive ? '#10B981' : '#EF4444',
                    }}
                  />
                  <span style={{ fontSize: 13, fontWeight: 600, color: store.isActive ? '#10B981' : '#EF4444' }}>
                    {store.isActive ? 'Online' : 'Offline'}
                  </span>
                </div>

                <button
                  onClick={() => handleSwitchStore(store.id)}
                  className={`pp-btn pp-btn-sm ${isActive ? 'pp-btn-secondary' : 'pp-btn-primary'}`}
                  disabled={isActive}
                  aria-label={`Switch to ${store.name}`}
                >
                  {isActive ? 'Console Open' : 'Switch Store'}
                  {!isActive && <ArrowRight size={14} />}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
