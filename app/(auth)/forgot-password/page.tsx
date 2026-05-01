'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, Lock, Mail } from 'lucide-react'
import { AuthService } from '@/services/auth.service'
import { toast } from 'sonner'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [email, setEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!email.trim()) return toast.error('Vui lòng nhập email')

    try {
      setLoading(true)
      const result = await AuthService.sendPasswordResetEmailOtp(email.trim())
      if (result.error) throw result.error
      setStep(2)
      setCountdown(60)
      toast.success('Đã gửi mã OTP tới email của bạn')
    } catch (err: any) {
      const msg = err?.message || 'Không thể gửi mã OTP'
      toast.error(msg)
      if (err?.code === 'cooldown' || err?.code === 'hour_limit' || err?.code === 'rate_limit') {
        setCountdown(60)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (otpCode.trim().length !== 6) return toast.error('Vui lòng nhập đủ 6 chữ số mã OTP')
    setStep(3)
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword.trim().length < 6) return toast.error('Mật khẩu mới tối thiểu 6 ký tự')

    try {
      setLoading(true)
      const verifyResult = await AuthService.verifyEmailOtp(email.trim(), otpCode.trim())
      if (verifyResult.error) throw new Error(verifyResult.error.message || 'Xác thực OTP thất bại')

      const updateResult = await AuthService.setPassword(newPassword.trim())
      if (updateResult.error) throw new Error(updateResult.error.message || 'Đặt lại mật khẩu thất bại')

      await AuthService.signOut()
      toast.success('Đặt lại mật khẩu thành công! Mời bạn đăng nhập.')
      router.push('/login')
    } catch (err: any) {
      toast.error(err?.message || 'Không thể đặt lại mật khẩu')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#FAFAFA]">
      {/* Left side */}
      <div className="hidden md:block w-[45%] lg:w-1/2 relative bg-[#001f3f] overflow-hidden flex-shrink-0">
        <img
          src="/register_bg.png"
          alt="Ocean background"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-black/20" />
        
        <div className="relative z-10 p-12 lg:p-16 h-full flex flex-col">
          {(step === 1 || step === 3) && (
            <div className="mt-auto mb-16">
              <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6 tracking-tight">
                Quên mật khẩu?
              </h2>
              <p className="text-white/90 text-lg lg:text-xl font-medium leading-relaxed max-w-md">
                Đừng lo lắng, chúng tôi sẽ giúp bạn lấy lại quyền truy cập vào không gian làm việc của mình.
              </p>
            </div>
          )}
          {step === 2 && (
             <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="mt-auto mb-16"
            >
              <h2 className="text-4xl lg:text-5xl font-extrabold text-white mb-2 leading-tight tracking-tight">
                Tracing the pulse <br /> of our oceans.
              </h2>
            </motion.div>
          )}
        </div>
      </div>

      {/* Right side */}
      <div className="flex-1 w-full md:w-[55%] lg:w-1/2 flex flex-col justify-center items-center p-8 lg:p-16 relative overflow-y-auto">
        <div className="w-full max-w-[400px]">
          {/* Logo */}
          <div className="mb-12">
             <div className="flex items-center gap-2 mb-8">
               {step === 2 && (
                  <div className="w-7 h-7 bg-[#006B75] rounded-md flex items-center justify-center">
                    <div className="w-3.5 h-3.5 border-[2.5px] border-white rounded-[4px]" />
                  </div>
               )}
               <span className={`text-xl font-bold text-[#006B75]`}>AquaTrace</span>
             </div>
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-3xl font-bold text-[#111827] mb-3 tracking-tight">Khôi phục tài khoản</h2>
                <p className="text-[#6B7280] text-sm mb-8 font-medium">
                  Nhập địa chỉ email của bạn để nhận mã xác nhận.
                </p>

                <form onSubmit={handleSendOtp} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#374151] tracking-wider uppercase">
                      EMAIL
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Nhập email của bạn"
                        required
                        className="w-full bg-[#F3F4F6] border-none rounded-xl px-12 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-[#006B75]/20 transition-all text-[#111827]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#006B75] hover:bg-[#005a63] text-white py-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 mt-2"
                  >
                    {loading ? 'Đang gửi...' : 'Gửi mã xác nhận'}
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>

                <div className="mt-8">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#006B75] hover:text-[#005a63] transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại Đăng nhập
                  </Link>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-3xl font-bold text-[#111827] mb-3 tracking-tight">Xác nhận mã OTP</h2>
                <p className="text-[#6B7280] text-sm mb-8 font-medium">
                  Vui lòng nhập mã xác nhận 6 chữ số đã được gửi đến email của bạn.
                </p>

                <form onSubmit={handleVerifyOtp} className="space-y-8">
                  <div className="flex justify-start w-full">
                    <InputOTP
                      maxLength={6}
                      value={otpCode}
                      onChange={(value) => setOtpCode(value)}
                      containerClassName="gap-2 sm:gap-3"
                    >
                      <InputOTPGroup className="gap-2 sm:gap-3">
                        <InputOTPSlot index={0} className="w-12 h-12 sm:w-14 sm:h-14 bg-[#F3F4F6] !border-none !rounded-xl text-xl font-bold text-[#111827] shadow-none" />
                        <InputOTPSlot index={1} className="w-12 h-12 sm:w-14 sm:h-14 bg-[#F3F4F6] !border-none !rounded-xl text-xl font-bold text-[#111827] shadow-none" />
                        <InputOTPSlot index={2} className="w-12 h-12 sm:w-14 sm:h-14 bg-[#F3F4F6] !border-none !rounded-xl text-xl font-bold text-[#111827] shadow-none" />
                        <InputOTPSlot index={3} className="w-12 h-12 sm:w-14 sm:h-14 bg-[#F3F4F6] !border-none !rounded-xl text-xl font-bold text-[#111827] shadow-none" />
                        <InputOTPSlot index={4} className="w-12 h-12 sm:w-14 sm:h-14 bg-[#F3F4F6] !border-none !rounded-xl text-xl font-bold text-[#111827] shadow-none" />
                        <InputOTPSlot index={5} className="w-12 h-12 sm:w-14 sm:h-14 bg-[#F3F4F6] !border-none !rounded-xl text-xl font-bold text-[#111827] shadow-none" />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#006B75] hover:bg-[#005a63] text-white py-4 rounded-xl text-sm font-semibold transition-all shadow-md active:scale-95"
                  >
                    Xác nhận
                  </button>
                </form>

                <div className="mt-8 text-center">
                  <p className="text-sm text-[#111827] font-medium">
                    Bạn chưa nhận được mã?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        if (countdown === 0) {
                          handleSendOtp()
                        }
                      }}
                      disabled={countdown > 0}
                      className="text-[#006B75] font-bold hover:underline disabled:opacity-50 disabled:no-underline"
                    >
                      {countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại mã'}
                    </button>
                  </p>
                </div>
                <div className="mt-6 text-center flex justify-center">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#6B7280] hover:text-[#374151] transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại
                  </button>
                </div>
              </motion.div>
            )}

             {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-3xl font-bold text-[#111827] mb-3 tracking-tight">Tạo mật khẩu mới</h2>
                <p className="text-[#6B7280] text-sm mb-8 font-medium">
                  Vui lòng nhập mật khẩu mới cho tài khoản của bạn.
                </p>

                <form onSubmit={handleResetPassword} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#374151] tracking-wider uppercase">
                      MẬT KHẨU MỚI
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Tối thiểu 6 ký tự"
                        minLength={6}
                        required
                        className="w-full bg-[#F3F4F6] border-none rounded-xl px-12 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-[#006B75]/20 transition-all text-[#111827]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#006B75] hover:bg-[#005a63] text-white py-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 mt-2"
                  >
                    {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#6B7280] hover:text-[#374151] transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
