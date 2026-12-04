import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export default async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  // Security Headers
  supabaseResponse.headers.set('X-Frame-Options', 'DENY')
  supabaseResponse.headers.set('X-Content-Type-Options', 'nosniff')
  supabaseResponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  supabaseResponse.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  )

  const hasDemoSession = request.cookies.has('payplus_demo_session')
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse
  }

  try {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    })

    // Race Supabase auth check with 800ms timeout to prevent hanging on dead remote URLs
    const authPromise = supabase.auth.getUser().catch(() => ({ data: { user: null } }))
    const timeoutPromise = new Promise<{ data: { user: any } }>((resolve) =>
      setTimeout(() => resolve({ data: { user: null } }), 800)
    )

    const { data: { user } } = await Promise.race([authPromise, timeoutPromise])

    const { pathname } = request.nextUrl

    // Protect dashboard routes
    const protectedPaths = [
      '/dashboard',
      '/transactions',
      '/reports',
      '/hq',
      '/settings',
      '/subscription',
      '/accountant',
    ]
    const isProtectedPath = protectedPaths.some((path) => pathname.startsWith(path))

    if (!user && !hasDemoSession && isProtectedPath) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }

    // Redirect authenticated users away from auth pages
    const authPaths = ['/login', '/register']
    const isAuthPath = authPaths.some((path) => pathname === path)

    if ((user || hasDemoSession) && isAuthPath) {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }
  } catch {
    // Graceful fallback for unroutable database connections
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
