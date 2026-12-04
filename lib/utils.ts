import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | string, currency = 'INR'): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num)
}

export function formatDate(date: Date | string, format: 'short' | 'long' | 'relative' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  
  if (format === 'relative') {
    const now = new Date()
    const diffMs = now.getTime() - d.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)
    
    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
  }
  
  if (format === 'long') {
    return d.toLocaleDateString('en-IN', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }
  
  return d.toLocaleDateString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export function maskUpiId(upiId: string): string {
  const parts = upiId.split('@')
  if (parts.length !== 2) return upiId
  const masked = parts[0].slice(0, 3) + '****'
  return `${masked}@${parts[1]}`
}

export function getUpiApp(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('gpay') || lower.includes('google pay')) return 'GPay'
  if (lower.includes('phonepe') || lower.includes('phone pe')) return 'PhonePe'
  if (lower.includes('paytm')) return 'Paytm'
  if (lower.includes('bhim')) return 'BHIM'
  if (lower.includes('amazon pay')) return 'Amazon Pay'
  if (lower.includes('whatsapp')) return 'WhatsApp Pay'
  if (lower.includes('cred')) return 'CRED'
  return 'UPI'
}
