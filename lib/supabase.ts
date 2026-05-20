import { createClient } from '@supabase/supabase-js'

// Dùng placeholder khi env vars chưa có (lúc Vercel build) để không crash
// Env vars PHẢI được set trong Vercel Dashboard để app chạy đúng
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'

const isBrowser = typeof window !== 'undefined'

const safeAuthStorage = isBrowser
  ? {
      getItem: (key: string) => {
        try {
          const raw = window.localStorage.getItem(key)
          if (!raw) return null

          const parsed = JSON.parse(raw)
          if (!parsed || typeof parsed !== 'object') return raw

          // Supabase session can be direct or nested in currentSession
          const session = 'currentSession' in parsed ? parsed.currentSession : parsed
          
          if (!session || typeof session !== 'object') {
            window.localStorage.removeItem(key)
            return null
          }

          const accessToken = (session as any).access_token
          const refreshToken = (session as any).refresh_token
          const expiresAt = (session as any).expires_at

          // A session without access_token is definitely invalid
          if (!accessToken) {
            window.localStorage.removeItem(key)
            return null
          }

          // A stale session without refresh_token will cause recurring 
          // "Invalid Refresh Token: Refresh Token Not Found" console errors.
          if (!refreshToken) {
            const now = Math.floor(Date.now() / 1000)
            // If expired or expiring in 10s and no refresh token, it's dead
            if (expiresAt && expiresAt < now + 10) {
              window.localStorage.removeItem(key)
              return null
            }
          }

          return raw
        } catch {
          try {
            window.localStorage.removeItem(key)
          } catch {
            // ignore
          }
          return null
        }
      },
      setItem: (key: string, value: string) => {
        window.localStorage.setItem(key, value)
      },
      removeItem: (key: string) => {
        window.localStorage.removeItem(key)
      },
    }
  : undefined

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: safeAuthStorage,
  },
})

// Prevent concurrent getUser() calls from clashing on storage locks in the browser
let userPromise: ReturnType<typeof supabase.auth.getUser> | null = null

export async function getCurrentUser() {
  if (userPromise) return userPromise
  
  userPromise = supabase.auth.getUser()
  
  try {
    const result = await userPromise
    return result
  } finally {
    // Clear the promise after a tick so subsequent calls (e.g. on page refresh or next action) get fresh data
    setTimeout(() => {
      userPromise = null
    }, 0)
  }
}
