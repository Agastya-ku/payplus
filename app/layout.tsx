import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: {
    default: 'PayPlus — Modern Merchant Companion',
    template: '%s | PayPlus',
  },
  description:
    'PayPlus automatically records UPI payment notifications, generates daily reports, and provides real-time business insights for Indian merchants.',
  keywords: ['UPI', 'payments', 'merchant', 'PayPlus', 'India', 'business'],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'PayPlus',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.variable} style={{ fontFamily: 'var(--font-inter), Inter, sans-serif' }}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
