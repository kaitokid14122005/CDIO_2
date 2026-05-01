import { supabase } from '@/lib/supabase'

// ========================
// CONSTANTS
// ========================
const OTP_COOLDOWN_MS = 60 * 1000
const MAX_PER_HOUR = 2
const ONE_HOUR_MS = 60 * 60 * 1000

// ========================
// TYPES
// ========================
type OtpCheckResult =
  | { ok: true; history: number[] }
  | { ok: false; code: 'cooldown' | 'hour_limit'; message: string }

type AuthResult<T = true> =
  | { data: T; error: null; message?: string }
  | { data: null; error: { message: string; code?: string } }

const isStaleRefreshTokenError = (message?: string | null) =>
  !!message && /invalid refresh token|refresh token not found/i.test(message)

// ========================
// STORAGE HELPER
// ========================
const getOtpHistory = (key: string): number[] => {
  try {
    const now = Date.now()
    const raw = JSON.parse(localStorage.getItem(key) || '[]') as number[]
    // Cleanup entries older than 1 hour on every read
    return raw.filter((t) => now - t < ONE_HOUR_MS)
  } catch {
    return []
  }
}

const saveOtpHistory = (key: string, history: number[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(history))
  } catch {
    // localStorage unavailable — degrade gracefully, server-side limit still applies
  }
}

// ========================
// UX-SIDE RATE LIMIT
// NOTE: This is UI-only. Real enforcement is handled server-side by Supabase.
// ========================
const checkOtpLimit = (key: string): OtpCheckResult => {
  const now = Date.now()
  const history = getOtpHistory(key)

  const lastSent = history.at(-1) ?? 0
  const cooldownLeft = Math.ceil((OTP_COOLDOWN_MS - (now - lastSent)) / 1000)

  if (cooldownLeft > 0) {
    return {
      ok: false,
      code: 'cooldown',
      message: `Vui lòng đợi ${cooldownLeft}s trước khi gửi lại.`,
    }
  }

  if (history.length >= MAX_PER_HOUR) {
    const waitMin = Math.ceil((ONE_HOUR_MS - (now - history[0])) / 60_000)
    return {
      ok: false,
      code: 'hour_limit',
      message: `Bạn đã gửi tối đa ${MAX_PER_HOUR} lần. Thử lại sau ${waitMin} phút.`,
    }
  }

  return { ok: true, history }
}

const markOtpSent = (key: string, history: number[]) => {
  saveOtpHistory(key, [...history, Date.now()])
}

// ========================
// SHARED OTP SENDER
// ========================
type SendEmailOtpOptions = {
  createUser?: boolean
  metadata?: Record<string, unknown>
}

type SendPhoneOtpOptions = {
  metadata?: Record<string, unknown>
}

const handleSupabaseOtpError = (status?: number): AuthResult => {
  if (status === 429) {
    return {
      data: null,
      error: {
        message: 'Hệ thống đang giới hạn gửi OTP. Vui lòng thử lại sau.',
        code: 'rate_limit',
      },
    }
  }
  return {
    data: null,
    error: { message: 'Vui lòng thử lại.' },
  }
}

// ========================
// AUTH SERVICE
// ========================
export const AuthService = {
  // ========================
  // EMAIL OTP
  // ========================

  /**
   * @param createUser - true: đăng ký, false: đăng nhập (user đã tồn tại)
   */
  async sendEmailOtp(
    email: string,
    { createUser = true, metadata }: SendEmailOtpOptions = {}
  ): Promise<AuthResult> {
    const key = `otp_email_${email}`
    const check = checkOtpLimit(key)

    if (!check.ok) {
      return { data: null, error: { message: check.message, code: check.code } }
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: createUser, data: metadata },
    })

    if (error) return handleSupabaseOtpError(error.status)

    markOtpSent(key, check.history)
    return { data: true, error: null, message: 'OTP đã gửi. Kiểm tra email nhé!' }
  },

  async verifyEmailOtp(email: string, token: string): Promise<AuthResult> {
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })

    if (error) {
      return { data: null, error: { message: 'OTP không hợp lệ hoặc đã hết hạn.' } }
    }

    return { data: true, error: null }
  },

  async sendPasswordResetEmailOtp(email: string): Promise<AuthResult> {
    return this.sendEmailOtp(email, { createUser: false })
  },

  // ========================
  // PHONE OTP
  // ========================
  async sendPhoneOtp(
    phone: string,
    { metadata }: SendPhoneOtpOptions = {}
  ): Promise<AuthResult> {
    const key = `otp_phone_${phone}`
    const check = checkOtpLimit(key)

    if (!check.ok) {
      return { data: null, error: { message: check.message, code: check.code } }
    }

    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: { shouldCreateUser: true, data: metadata },
    })

    if (error) return handleSupabaseOtpError(error.status)

    markOtpSent(key, check.history)
    return { data: true, error: null, message: 'OTP đã gửi qua SMS.' }
  },

  async verifyPhoneOtp(phone: string, token: string): Promise<AuthResult> {
    const { error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' })

    if (error) {
      return { data: null, error: { message: 'OTP không đúng hoặc đã hết hạn.' } }
    }

    return { data: true, error: null }
  },

  // ========================
  // PASSWORD AUTH
  // ========================
  async signInWithEmail(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password })
  },

  async signInWithPhone(phone: string, password: string) {
    return supabase.auth.signInWithPassword({ phone, password })
  },

  async signUpWithEmail(email: string, password: string, displayName: string) {
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    })
  },

  async signUpWithPhone(phone: string, password: string, displayName: string) {
    return supabase.auth.signUp({
      phone,
      password,
      options: { data: { display_name: displayName } },
    })
  },

  // ========================
  // OAUTH
  // ========================
  async signInWithGoogle() {
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    })
  },

  // ========================
  // SESSION
  // ========================
  async signOut() {
    const result = await supabase.auth.signOut()

    // Session in localStorage can become stale after DB/Auth resets.
    // In that case, clear local scope to stop recurring auth console errors.
    if (result.error && isStaleRefreshTokenError(result.error.message)) {
      await supabase.auth.signOut({ scope: 'local' })
      return { error: null }
    }

    return result
  },

  async getSession() {
    const result = await supabase.auth.getSession()

    if (result.error && isStaleRefreshTokenError(result.error.message)) {
      await supabase.auth.signOut({ scope: 'local' })
      return { data: { session: null }, error: null }
    }

    return result
  },

  async getUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error && isStaleRefreshTokenError(error.message)) {
        await supabase.auth.signOut({ scope: 'local' })
        return null
      }
      
      return user
    } catch {
      return null
    }
  },

  async setPassword(password: string) {
    return supabase.auth.updateUser({ password })
  },
}