'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { login } from '@/lib/actions/auth.actions'
import { Zap, Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react'

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  async function handleSubmit(formData: FormData) {
    setError(null)
    startTransition(async () => {
      const result = (await login(formData)) as { error?: string } | undefined
      if (result?.error) setError(result.error)
    })
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#F8FAFC', fontFamily: 'Inter, sans-serif' }}>
      {/* ── Left panel: Dark Navy ────────────────────────────── */}
      <div
        style={{
          flex: 1,
          background: '#0F172A',
          padding: '60px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
        }}
        className="hidden lg:flex"
      >
        {/* Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: '#10B981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Zap size={22} color="#FFFFFF" />
          </div>
          <div>
            <span style={{ fontSize: 22, fontWeight: 800, color: '#F8FAFC', letterSpacing: '-0.02em' }}>
              PayPlus
            </span>
            <span style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '.12em' }}>
              Merchant Companion
            </span>
          </div>
        </div>

        {/* Center Content */}
        <div style={{ maxWidth: 520 }}>
          <h1 style={{ fontSize: 40, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.15, letterSpacing: '-0.03em' }}>
            Every payment.<br />
            Automatically captured.
          </h1>
          <p style={{ fontSize: 16, color: '#94A3B8', marginTop: 16, lineHeight: 1.6 }}>
            PayPlus automatically records every UPI payment, generates daily reports and keeps your business updated.
          </p>

          {/* Feature List */}
          <div style={{ marginTop: 36, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              'Automatic Payment Detection',
              'WhatsApp Reports',
              'Fraud Protection',
              'Multi Store Ready',
            ].map((feat) => (
              <div key={feat} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <CheckCircle2 size={20} color="#10B981" />
                <span style={{ fontSize: 15, fontWeight: 600, color: '#E2E8F0' }}>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p style={{ fontSize: 13, color: '#475569' }}>
          © {new Date().getFullYear()} PayPlus. Built for Indian merchants.
        </p>
      </div>

      {/* ── Right panel: White Form Card ──────────────────────── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div
          style={{
            width: '100%',
            maxWidth: 440,
            background: '#FFFFFF',
            borderRadius: 24,
            padding: 40,
            boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
            border: '1px solid #E2E8F0',
          }}
        >
          {/* Mobile Logo Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }} className="lg:hidden">
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={18} color="#FFFFFF" />
            </div>
            <span style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>PayPlus</span>
          </div>

          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 28, fontWeight: 800, color: '#111827', letterSpacing: '-0.02em' }}>
              Welcome back
            </h2>
            <p style={{ fontSize: 15, color: '#64748B', marginTop: 4 }}>
              Sign in to your PayPlus merchant account
            </p>
          </div>

          <form action={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <label htmlFor="email" style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 8 }}>
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="merchant@store.in"
                style={{
                  width: '100%',
                  height: 48,
                  padding: '0 16px',
                  borderRadius: 12,
                  border: '1px solid #CBD5E1',
                  fontSize: 15,
                  color: '#111827',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label htmlFor="password" style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>
                  Password
                </label>
                <a href="#" style={{ fontSize: 13, fontWeight: 600, color: '#10B981', textDecoration: 'none' }}>
                  Forgot password?
                </a>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    height: 48,
                    paddingLeft: 16,
                    paddingRight: 44,
                    borderRadius: 12,
                    border: '1px solid #CBD5E1',
                    fontSize: 15,
                    color: '#111827',
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#EF4444', fontSize: 14, fontWeight: 600 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isPending}
              style={{
                width: '100%',
                height: 48,
                borderRadius: 12,
                background: '#10B981',
                color: '#FFFFFF',
                fontSize: 16,
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                transition: 'background 0.15s ease',
              }}
            >
              {isPending ? <Loader2 size={18} className="animate-spin" /> : null}
              {isPending ? 'Signing in...' : 'Sign In'}
            </button>

            <form action={handleSubmit}>
              <input type="hidden" name="isDemo" value="true" />
              <button
                type="submit"
                disabled={isPending}
                style={{
                  width: '100%',
                  height: 44,
                  borderRadius: 12,
                  background: '#F1F5F9',
                  color: '#0F172A',
                  fontSize: 14,
                  fontWeight: 700,
                  border: '1px solid #CBD5E1',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginTop: 8,
                }}
              >
                ⚡ Quick Demo Merchant Sign In
              </button>
            </form>
          </form>

          <div style={{ marginTop: 20, padding: '12px 14px', borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 13, color: '#64748B' }}>
            <strong>Demo Credentials:</strong><br />
            Email: <code style={{ color: '#0F172A', fontWeight: 600 }}>demo@payplus.in</code><br />
            Password: <code style={{ color: '#0F172A', fontWeight: 600 }}>demo123</code>
          </div>

          <p style={{ textAlign: 'center', fontSize: 14, color: '#64748B', marginTop: 20 }}>
            Don&apos;t have an account?{' '}
            <Link href="/register" style={{ color: '#10B981', fontWeight: 700, textDecoration: 'none' }}>
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
