'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Bell, Search, ChevronDown, Home } from 'lucide-react'
import { useState } from 'react'

const BREADCRUMB: Record<string, string> = {
  '/dashboard':    'Dashboard',
  '/transactions': 'Payments',
  '/reports':      'Reports',
  '/hq':           'Stores',
  '/subscription': 'Subscription',
  '/settings':     'Settings',
  '/admin':        'Admin',
}

interface Props {
  merchant?: { fullName: string; email: string }
  stores?: { id: string; name: string }[]
}

export default function TopBar({ merchant, stores = [] }: Props) {
  const pathname = usePathname()
  const [focused, setFocused] = useState(false)

  const base  = '/' + (pathname.split('/')[1] || '')
  const label = BREADCRUMB[base] || 'PayPlus'

  const initials = merchant?.fullName
    ? merchant.fullName.trim().split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'M'

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 30,
        height: 72,
        background: 'rgba(255,255,255,.92)',
        borderBottom: '1px solid #E2E8F0',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 32px',
        gap: 16,
        flexShrink: 0,
      }}
    >
      {/* ── Breadcrumb ────────────────────────────────── */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
        <Link
          href="/dashboard"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 13,
            color: '#94A3B8',
            textDecoration: 'none',
            transition: 'color .12s',
          }}
          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = '#64748B')}
          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = '#94A3B8')}
        >
          <Home size={13} />
          <span className="tb-home">Home</span>
        </Link>
        <span style={{ fontSize: 13, color: '#CBD5E1' }}>›</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#0F172A' }}>
          {label}
        </span>
      </nav>

      {/* ── Store selector ───────────────────────────── */}
      {stores.length > 0 && (
        <div style={{ position: 'relative', marginLeft: 4 }} className="tb-stores">
          <select
            style={{
              appearance: 'none',
              WebkitAppearance: 'none',
              height: 36,
              padding: '0 32px 0 12px',
              borderRadius: 9,
              border: '1.5px solid #E2E8F0',
              background: '#fff',
              fontSize: 13,
              fontWeight: 500,
              color: '#0F172A',
              cursor: 'pointer',
              outline: 'none',
              fontFamily: 'inherit',
            }}
            aria-label="Switch store"
          >
            <option value="">All Stores</option>
            {stores.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <ChevronDown
            size={13}
            style={{
              position: 'absolute', right: 10, top: '50%',
              transform: 'translateY(-50%)',
              color: '#94A3B8', pointerEvents: 'none',
            }}
          />
        </div>
      )}

      {/* ── Spacer ────────────────────────────────────── */}
      <div style={{ flex: 1 }} />

      {/* ── Search ───────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          height: 36,
          padding: '0 12px',
          borderRadius: 9,
          border: `1.5px solid ${focused ? '#10B981' : '#E2E8F0'}`,
          background: '#fff',
          boxShadow: focused ? '0 0 0 3px rgba(16,185,129,.14)' : 'none',
          width: focused ? 200 : 140,
          transition: 'all .2s ease',
        }}
        className="tb-search"
      >
        <Search size={14} style={{ color: '#94A3B8', flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Search…"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1,
            border: 'none',
            background: 'transparent',
            fontSize: 13,
            color: '#0F172A',
            outline: 'none',
            fontFamily: 'inherit',
          }}
          aria-label="Search"
        />
      </div>

      {/* ── Bell ──────────────────────────────────────── */}
      <button
        style={{
          width: 36, height: 36, borderRadius: 9,
          border: '1.5px solid #E2E8F0',
          background: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', transition: 'border-color .12s, color .12s',
          color: '#64748B',
        }}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLElement
          el.style.borderColor = '#10B981'
          el.style.color = '#10B981'
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLElement
          el.style.borderColor = '#E2E8F0'
          el.style.color = '#64748B'
        }}
        aria-label="Notifications"
      >
        <Bell size={16} />
      </button>

      {/* ── Plan pill ─────────────────────────────────── */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 5,
          padding: '4px 11px', borderRadius: 99,
          background: 'rgba(16,185,129,.08)',
          border: '1px solid rgba(16,185,129,.18)',
        }}
        className="tb-plan"
      >
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981' }} />
        <span style={{ fontSize: 12, fontWeight: 700, color: '#10B981', letterSpacing: '.01em' }}>
          PRO
        </span>
      </div>

      {/* ── Date ──────────────────────────────────────── */}
      <span
        suppressHydrationWarning
        style={{ fontSize: 13, color: '#64748B' }}
        className="tb-date"
      >
        {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
      </span>

      {/* ── Avatar ────────────────────────────────────── */}
      <button
        style={{
          width: 36, height: 36, borderRadius: '50%',
          background: '#10B981',
          border: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, fontWeight: 700, color: '#fff',
          cursor: 'pointer',
          flexShrink: 0,
          boxShadow: '0 2px 6px rgba(16,185,129,.3)',
        }}
        title={merchant?.fullName || 'Profile'}
        aria-label="Profile"
      >
        {initials}
      </button>

      {/* Responsive helpers */}
      <style>{`
        @media (max-width: 900px) {
          .tb-stores { display: none !important; }
          .tb-date   { display: none !important; }
          .tb-plan   { display: none !important; }
        }
        @media (max-width: 600px) {
          .tb-search { display: none !important; }
          .tb-home   { display: none !important; }
        }
      `}</style>
    </header>
  )
}
