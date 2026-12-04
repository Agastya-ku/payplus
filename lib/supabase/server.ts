import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
          }
        },
      },
    }
  )

  return client
}

export async function getUserWithTimeout(supabaseClient: any) {
  try {
    const authPromise = supabaseClient.auth.getUser().catch(() => ({ data: { user: null } }))
    const timeoutPromise = new Promise<{ data: { user: any } }>((resolve) =>
      setTimeout(() => resolve({ data: { user: null } }), 800)
    )
    const result = await Promise.race([authPromise, timeoutPromise])
    return result.data?.user || null
  } catch {
    return null
  }
}
