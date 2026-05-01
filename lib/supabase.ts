import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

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
