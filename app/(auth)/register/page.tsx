'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ArrowRight, Mail, Phone, User, Lock } from 'lucide-react'
import { AuthService } from '@/services/auth.service'
import { toast } from 'sonner'

export default function RegisterPage() {
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email')
  const [loading, setLoading] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  const router = useRouter()

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  // States cho form
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [farmName, setFarmName] = useState('')
  const [password, setPassword] = useState('')

  const normalizePhone = (value: string) => {
    const digits = value.replace(/[^\d]/g, '')
    if (!digits) return ''
    if (digits.startsWith('0')) return `+84${digits.slice(1)}`
    if (digits.startsWith('84')) return `+${digits}`
    if (value.trim().startsWith('+')) return value.trim()
    return `+${digits}`
  }

  const parseRateLimitSeconds = (message: string) => {
    const lower = message.toLowerCase()
    const afterMatch = lower.match(/after\s+(\d+)\s*(second|seconds|s)/)
    if (afterMatch?.[1]) return Number(afterMatch[1])

    const waitMatch = lower.match(/wait\s+(\d+)\s*(second|seconds|s)/)
    if (waitMatch?.[1]) return Number(waitMatch[1])

    return 60
  }

  const isRateLimitError = (error: any, messageLower: string) => {
    const status = Number(error?.status || 0)
    const code = String(error?.code || '').toLowerCase()
    return (
      status === 429 ||
      code.includes('rate') ||
      code.includes('limit') ||
      messageLower.includes('rate limit') ||
      messageLower.includes('too many requests') ||
      messageLower.includes('security purposes')
    )
  }

  const getDebugErrorLabel = (error: any) => {
    const status = error?.status ? `status=${error.status}` : null
    const code = error?.code ? `code=${error.code}` : null
    return [status, code].filter(Boolean).join(', ')
  }

  const handleSendOtp = async () => {
    if (!fullName.trim()) return toast.error('Vui lòng nhập họ và tên')
    if (authMethod === 'email' && !email.trim()) return toast.error('Vui lòng nhập email')
    if (authMethod === 'phone' && !phone.trim()) return toast.error('Vui lòng nhập số điện thoại')
    if (!password.trim()) return toast.error('Vui lòng nhập mật khẩu')
    if (password.trim().length < 6) return toast.error('Mật khẩu tối thiểu 6 ký tự')

    try {
      setSendingOtp(true)
      const metadata = {
        display_name: fullName.trim(),
        farm_name: farmName.trim() || null,
      }

      if (authMethod === 'email') {
        const result = await AuthService.sendEmailOtp(email.trim(), {
          createUser: true,
          metadata,
        })
        if (result.error) throw result.error
        toast.success('Đã gửi mã OTP qua email')
      } else {
        const normalizedPhone = normalizePhone(phone)
        if (!normalizedPhone.startsWith('+')) return toast.error('Số điện thoại không hợp lệ')
        const result = await AuthService.sendPhoneOtp(normalizedPhone, { metadata })
        if (result.error) throw result.error
        setPhone(normalizedPhone)
        toast.success('Đã gửi mã OTP qua SMS')
      }
      setOtpSent(true)
      setCountdown(60) // Bắt đầu đếm ngược 60s
    } catch (err: any) {
      const rawMessage = err?.message || ''
      const msg = rawMessage.toLowerCase()
      const debugLabel = getDebugErrorLabel(err)

      if (isRateLimitError(err, msg)) {
        const waitSeconds = parseRateLimitSeconds(rawMessage)
        toast.error(
          `Supabase đang giới hạn gửi OTP. Vui lòng đợi ${waitSeconds}s rồi thử lại.${debugLabel ? ` (${debugLabel})` : ''}`
        )
        // Chỉ khóa nút theo thời gian backend yêu cầu để tránh spam request.
        setCountdown(waitSeconds)
      } else if (msg.includes('email') && (msg.includes('invalid') || msg.includes('not valid'))) {
        toast.error(`Email không hợp lệ. Vui lòng kiểm tra lại địa chỉ email.${debugLabel ? ` (${debugLabel})` : ''}`)
      } else if (msg.includes('smtp') || msg.includes('mail')) {
        toast.error(
          `Hệ thống gửi email OTP đang lỗi từ phía máy chủ. Vui lòng thử lại sau ít phút.${debugLabel ? ` (${debugLabel})` : ''}`
        )
      } else {
        toast.error(
          rawMessage
            ? `Gửi OTP thất bại: ${rawMessage}${debugLabel ? ` (${debugLabel})` : ''}`
            : `Gửi OTP thất bại${debugLabel ? ` (${debugLabel})` : ''}`
        )
      }
    } finally {
      setSendingOtp(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otpSent) return toast.error('Vui lòng bấm gửi mã OTP trước')
    if (!otpCode.trim()) return toast.error('Vui lòng nhập mã OTP')
    if (otpCode.trim().length !== 6) return toast.error('Mã OTP gồm 6 chữ số')
    if (!password.trim()) return toast.error('Vui lòng nhập mật khẩu')
    if (password.trim().length < 6) return toast.error('Mật khẩu tối thiểu 6 ký tự')

    try {
      setLoading(true)
      if (authMethod === 'email') {
        const result = await AuthService.verifyEmailOtp(email.trim(), otpCode.trim())
        if (result.error) {
          const msg = result.error.message
          if (msg?.includes('expired')) throw new Error('Mã OTP đã hết hạn, vui lòng gửi lại mã mới')
          if (msg?.includes('invalid')) throw new Error('Mã OTP không đúng, vui lòng kiểm tra lại')
          throw new Error(msg || 'Xác thực OTP thất bại')
        }
      } else {
        const result = await AuthService.verifyPhoneOtp(normalizePhone(phone), otpCode.trim())
        if (result.error) {
          const msg = result.error.message
          if (msg?.includes('expired')) throw new Error('Mã OTP đã hết hạn, vui lòng gửi lại mã mới')
          if (msg?.includes('invalid')) throw new Error('Mã OTP không đúng, vui lòng kiểm tra lại')
          throw new Error(msg || 'Xác thực OTP thất bại')
        }
      }
      const passwordResult = await AuthService.setPassword(password.trim())
      if (passwordResult.error) {
        throw new Error(passwordResult.error.message || 'Thiết lập mật khẩu thất bại')
      }
      await AuthService.signOut()
      toast.success('Đăng ký thành công! Mời bạn đăng nhập.')
      router.push('/login')
    } catch (err: any) {
      toast.error(err?.message || 'Xác thực OTP thất bại')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full w-full overflow-hidden">


      {/* Left Panel */}
      <div className="hidden md:block md:w-1/2 relative overflow-hidden bg-[#001f3f] flex-shrink-0">
        <img
          src="/register_bg.png"
          alt="Deep ocean coral reef with tech circuitry"
          className="absolute w-full h-full object-cover scale-105"
        />
        <div className="absolute bg-black/30"></div>

        <div className="relative z-10 p-16 flex flex-col h-full">
          <Link href="/">
            <h1 className="text-3xl font-black text-white italic tracking-tighter">AquaTrace</h1>
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-md mt-[30px] mb-12"
          >
            <h2 className="text-5xl font-extrabold text-white mb-6 leading-tight tracking-tight">
              Kiến tạo giá trị <br /> cho tương lai.
            </h2>
          </motion.div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full md:w-1/2 flex-shrink-0 bg-[#FAFAFA] overflow-y-auto flex flex-col justify-center">
        <div className="max-w-md w-full mx-auto">
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <h2 className="text-3xl font-black text-[#2C3E50] mb-3 tracking-tight">Tạo tài khoản mới</h2>


            {/* Auth Method Tabs */}
            <div className="flex p-1 bg-[#E3F2FD]/50 rounded-xl mb-8">
              <button
                onClick={() => {
                  setAuthMethod('email')
                  setOtpSent(false)
                  setOtpCode('')
                  setCountdown(0)
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold rounded-lg transition-all ${authMethod === 'email' ? 'bg-white shadow-lg text-[#006B75]' : 'text-[#2C3E50] hover:text-[#006B75]'
                  }`}
              >
                <Mail className="h-3.5 w-3.5" />
                Đăng ký Email
              </button>
              <button
                onClick={() => {
                  setAuthMethod('phone')
                  setOtpSent(false)
                  setOtpCode('')
                  setCountdown(0)
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold rounded-lg transition-all ${authMethod === 'phone' ? 'bg-white shadow-lg text-[#006B75]' : 'text-[#2C3E50] hover:text-[#006B75]'
                  }`}
              >
                <Phone className="h-3.5 w-3.5" />
                Số điện thoại
              </button>
            </div>

            <form className="space-y-5" onSubmit={handleRegister}>
              {/* Họ và tên */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#2C3E50] tracking-widest uppercase ml-1">Họ và tên</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    required
                    className="w-full bg-white border border-[#D6E4E5] rounded-xl px-11 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/5 transition-all font-medium text-[#2C3E50]"
                  />
                </div>
              </div>

              {/* Email / SĐT */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#2C3E50] tracking-widest uppercase ml-1">
                  {authMethod === 'email' ? 'Email Đăng Ký' : 'Số điện thoại'}
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                  {authMethod === 'email' ? (
                    <>
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          setOtpSent(false)
                        }}
                        placeholder="name@company.com"
                        required
                        className="w-full bg-white border border-[#D6E4E5] rounded-xl px-11 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/5 transition-all font-medium text-[#2C3E50]"
                      />
                    </>
                  ) : (
                    <>
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1 border-r border-slate-200 pr-2">
                        <Phone className="h-4 w-4 text-slate-400" />
                        <span className="text-[10px] font-bold text-slate-500">+84</span>
                      </div>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value)
                          setOtpSent(false)
                        }}
                        placeholder="0123 456 789"
                        required
                        className="w-full bg-white border border-[#D6E4E5] rounded-xl pl-20 pr-4 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/5 transition-all font-medium text-[#2C3E50]"
                      />
                    </>
                  )}
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={sendingOtp || loading || countdown > 0}
                    className="bg-[#006B75] hover:bg-[#005a63] text-white px-4 py-3.5 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 whitespace-nowrap disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {sendingOtp ? 'Đang gửi...' : countdown > 0 ? `Gửi lại sau ${countdown}s` : otpSent ? 'Gửi lại mã' : 'Gửi mã'}
                  </button>
                </div>
              </div>

              {/* Mật khẩu */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#2C3E50] tracking-widest uppercase ml-1">Mật khẩu</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    minLength={6}
                    required
                    className="w-full bg-white border border-[#D6E4E5] rounded-xl px-11 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/5 transition-all font-medium text-[#2C3E50]"
                  />
                </div>
              </div>

              {/* OTP */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#2C3E50] tracking-widest uppercase ml-1">Mã OTP</label>
                {otpSent && authMethod === 'email' && (
                  <p className="text-xs text-[#006B75] font-medium ml-1">
                    ✉️ Kiểm tra email <strong>{email}</strong> — nhập mã 6 chữ số bạn nhận được
                  </p>
                )}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Nhập mã 6 chữ số"
                  className="w-full bg-white border border-[#D6E4E5] rounded-xl px-4 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/5 transition-all font-medium text-[#2C3E50] tracking-widest"
                />
              </div>

              {/* Tên trang trại */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#2C3E50] tracking-widest uppercase ml-1">
                  Tên trang trại (Tùy chọn)
                </label>
                <input
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="Ví dụ: Trang Trại Miền Tây"
                  className="w-full bg-white border border-[#D6E4E5] rounded-xl px-4 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/5 transition-all font-medium text-[#2C3E50]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || sendingOtp}
                className="w-full bg-[#006B75] hover:bg-[#005a63] text-white py-4 rounded-xl font-black text-sm transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 mt-6 disabled:opacity-70"
              >
                {loading ? 'Đang xác thực...' : 'Xác thực OTP và tạo tài khoản'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-8 pt-8 border-t border-[#D6E4E5] text-center">
              <p className="text-xs font-medium text-[#2C3E50]">
                Đã có tài khoản?{' '}
                <Link href="/login" className="font-black text-[#006B75] hover:text-[#005a63] transition-colors">
                  Đăng nhập ngay
                </Link>
              </p>
            </div>

          </motion.div>
        </div>
      </div>
    </div>

  )
}