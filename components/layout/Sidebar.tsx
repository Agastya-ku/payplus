'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  CreditCard,
  FileText,
  Store,
  Calculator,
  Settings,
  BadgePercent,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Zap,
} from 'lucide-react'
import { useTheme } from '@/components/theme-provider'
import { logout } from '@/lib/actions/auth.actions'
import { useState, useEffect } from 'react'

/* ── Nav config (Strictly 5 items per PRD) ──────────── */
const NAV = [
  { href: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard',    sub: 'Home & earnings'   },
  { href: '/transactions', icon: CreditCard,       label: 'Payments',     sub: 'All transactions'  },
  { href: '/reports',      icon: FileText,         label: 'Reports',      sub: 'Daily & weekly'    },
  { href: '/hq',           icon: Store,            label: 'Stores',       sub: 'Manage branches'   },
  { href: '/settings',     icon: Settings,         label: 'Settings',     sub: 'Preferences'       },
]

interface Props {
  merchant?: {
    fullName: string
    email: string
    avatarUrl?: string | null
    role?: string
  }
}

export default function Sidebar({ merchant }: Props) {
  const pathname         = usePathname()
  const { theme, setTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => { setMobileOpen(false) }, [pathname])
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const initials = merchant?.fullName
    ? merchant.fullName.trim().split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'M'

  /* ── Sidebar panel (shared between desktop + mobile) ── */
  const Panel = () => (
    <aside
      style={{
        width: 270,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#0F172A',
        borderRight: '1px solid rgba(255,255,255,.06)',
      }}
    >
      {/* ── Logo ──────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 72,
          padding: '0 20px',
          borderBottom: '1px solid rgba(255,255,255,.06)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: '#10B981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Zap size={17} color="#fff" />
          </div>
          <div>
            <p style={{ fontSize: 15, fontWeight: 700, color: '#F8FAFC', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
              PayPlus
            </p>
            <p style={{ fontSize: 10, fontWeight: 500, color: '#475569', letterSpacing: '.12em', textTransform: 'uppercase', marginTop: 2 }}>
              Business Console
            </p>
          </div>
        </div>

        {/* Mobile close */}
        <button
          className="md-hide"
          onClick={() => setMobileOpen(false)}
          style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'transparent', border: 'none',
            color: '#64748B', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* ── Nav label ─────────────────────────────────── */}
      <div style={{ padding: '20px 20px 8px' }}>
        <p style={{
          fontSize: 10, fontWeight: 700, letterSpacing: '.12em',
          textTransform: 'uppercase', color: '#334155',
        }}>
          Menu
        </p>
      </div>

      {/* ── Navigation ────────────────────────────────── */}
      <nav style={{ flex: 1, padding: '0 12px', overflowY: 'auto' }}>
        {NAV.map(item => {
          const active = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 10,
                marginBottom: 2,
                textDecoration: 'none',
                background: active ? 'rgba(16,185,129,.12)' : 'transparent',
                color: active ? '#10B981' : '#94A3B8',
                position: 'relative',
                transition: 'background .14s ease, color .14s ease',
              }}
              onMouseEnter={e => {
                if (!active) {
                  const el = e.currentTarget as HTMLElement
                  el.style.background = 'rgba(255,255,255,.05)'
                  el.style.color = '#CBD5E1'
                }
              }}
              onMouseLeave={e => {
                if (!active) {
                  const el = e.currentTarget as HTMLElement
                  el.style.background = 'transparent'
                  el.style.color = '#94A3B8'
                }
              }}
            >
              {/* Active bar */}
              {active && (
                <span style={{
                  position: 'absolute',
                  left: 0,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 3,
                  height: 20,
                  borderRadius: '0 3px 3px 0',
                  background: '#10B981',
                }} />
              )}

              <item.icon size={18} strokeWidth={active ? 2.5 : 1.8} style={{ flexShrink: 0 }} />

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  fontSize: 14,
                  fontWeight: active ? 700 : 500,
                  lineHeight: 1.2,
                  color: 'inherit',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  {item.label}
                </p>
                {!active && (
                  <p style={{
                    fontSize: 11, color: '#334155', marginTop: 1,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {item.sub}
                  </p>
                )}
              </div>
            </Link>
          )
        })}
      </nav>

      {/* ── Bottom section ────────────────────────────── */}
      <div style={{
        padding: '12px',
        borderTop: '1px solid rgba(255,255,255,.06)',
        flexShrink: 0,
      }}>

        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 12px',
            borderRadius: 10,
            background: 'transparent',
            border: 'none',
            color: '#64748B',
            fontSize: 14,
            fontWeight: 500,
            cursor: 'pointer',
            marginBottom: 2,
            fontFamily: 'inherit',
            transition: 'background .14s, color .14s',
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLElement
            el.style.background = 'rgba(255,255,255,.05)'
            el.style.color = '#94A3B8'
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLElement
            el.style.background = 'transparent'
            el.style.color = '#64748B'
          }}
          aria-label="Toggle theme"
        >
          {theme === 'dark'
            ? <Sun size={16} style={{ flexShrink: 0 }} />
            : <Moon size={16} style={{ flexShrink: 0 }} />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        {/* Profile card */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 12px',
          borderRadius: 10,
          background: 'rgba(255,255,255,.04)',
          marginBottom: 2,
        }}>
          <div style={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            background: '#10B981',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            fontWeight: 700,
            color: '#fff',
            flexShrink: 0,
          }}>
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{
              fontSize: 13, fontWeight: 600, color: '#F1F5F9',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.2,
            }}>
              {merchant?.fullName || 'Merchant'}
            </p>
            <p style={{
              fontSize: 11, color: '#475569', marginTop: 2,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>
              {merchant?.email || ''}
            </p>
          </div>
        </div>

        {/* Sign out */}
        <form action={logout}>
          <button
            type="submit"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'transparent',
              border: 'none',
              color: '#64748B',
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'background .14s, color .14s',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLElement
              el.style.background = 'rgba(239,68,68,.08)'
              el.style.color = '#EF4444'
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLElement
              el.style.background = 'transparent'
              el.style.color = '#64748B'
            }}
            aria-label="Sign out"
          >
            <LogOut size={16} style={{ flexShrink: 0 }} />
            <span>Sign Out</span>
          </button>
        </form>
      </div>
    </aside>
  )

  return (
    <>
      {/* ── Desktop ───────────────────────────────── */}
      <div className="pp-sidebar-desktop">
        <Panel />
      </div>

      {/* ── Mobile hamburger ─────────────────────── */}
      <button
        className="pp-sidebar-burger"
        onClick={() => setMobileOpen(true)}
        style={{
          position: 'fixed', top: 18, left: 16, zIndex: 50,
          width: 40, height: 40, borderRadius: 10,
          background: '#0F172A', border: '1px solid rgba(255,255,255,.08)',
          color: '#94A3B8', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      {/* ── Mobile drawer ────────────────────────── */}
      {mobileOpen && (
        <>
          <div
            className="pp-overlay"
            onClick={() => setMobileOpen(false)}
          />
          <div
            style={{
              position: 'fixed', top: 0, left: 0, zIndex: 50,
              height: '100%',
              animation: 'pp-slide-left .22s ease',
            }}
          >
            <Panel />
          </div>
        </>
      )}

      <style>{`
        .pp-sidebar-desktop {
          display: flex;
          height: 100%;
        }
        .pp-sidebar-burger {
          display: none;
        }
        .md-hide {
          display: none;
        }
        @media (max-width: 768px) {
          .pp-sidebar-desktop { display: none; }
          .pp-sidebar-burger   { display: flex; }
          .md-hide             { display: flex !important; }
        }
      `}</style>
    </>
  )
}
