'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Waves, Eye, EyeOff, Mail, Phone, LogIn, Send } from 'lucide-react'
import { AuthService } from '@/services/auth.service'
import { toast } from 'sonner'

export default function LoginPage() {
  const router = useRouter()
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  // States cho form
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')

  React.useEffect(() => {
    router.prefetch('/dashboard')
  }, [router])

  const handleGoogleLogin = async () => {
    try {
      setLoading(true)
      // Đăng xuất phiên cũ trước để đảm bảo luôn mở trang Google
      await AuthService.signOut()
      const { error } = await AuthService.signInWithGoogle()
      if (error) throw error
    } catch (err: any) {
      toast.error(err?.message || 'Không thể đăng nhập bằng Gmail')
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setLoading(true)

      let result
      if (authMethod === 'email') {
        result = await AuthService.signInWithEmail(email, password)
      } else {
        if (!phone) return toast.error('Vui lòng nhập số điện thoại')
        result = await AuthService.signInWithPhone(phone, password)
      }

      if (result.error) {
        // Tự động đăng ký nếu là tài khoản demo dùng lần đầu
        const isDemoEmail = authMethod === 'email' && email === 'admin@aquatrace.com' && password === 'admin123'
        const isDemoPhone = authMethod === 'phone' && phone === '0123456789' && password === 'admin123'

        if (isDemoEmail || isDemoPhone) {
          try {
            let signUpResult
            if (isDemoEmail) {
              signUpResult = await AuthService.signUpWithEmail(email, password, 'Admin Demo')
            } else {
              signUpResult = await AuthService.signUpWithPhone(phone, password, 'Demo Phone')
            }

            if (!signUpResult.error) {
              if (authMethod === 'email') {
                result = await AuthService.signInWithEmail(email, password)
              } else {
                result = await AuthService.signInWithPhone(phone, password)
              }
            }
          } catch (signUpErr) {
            console.error('Auto signup demo failed:', signUpErr)
          }

          // Fallback nếu không có kết nối DB hoặc không tạo được session thực
          if (result.error) {
            toast.warning('Đăng nhập chế độ Demo (Ngoại tuyến). Không thể ghi/sửa dữ liệu CSDL.')
            router.replace('/dashboard')
            return
          }
        } else {
          throw result.error
        }
      }

      toast.success('Đăng nhập thành công!')
      router.replace('/dashboard')
    } catch (err: any) {
      toast.error(err?.message || 'Sai thông tin đăng nhập hoặc mật khẩu')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Left Panel: Background Image */}
      <div className="hidden md:flex w-1/2 relative overflow-hidden bg-[#006B75]">
        <img
          src="/login.png"
          alt="Login background"
          className="w-full h-full object-cover scale-x-105 scale-y-100"
        />
        <div className="absolute bg-black/20"></div>
        <div className="relative z-10 p-16 flex flex-col h-full">
          <Link href="/">
            <h1 className="text-3xl font-black text-white italic tracking-tighter">AquaTrace</h1>
          </Link>
        </div>
      </div>

      {/* Right Panel: Login Form */}
      <div className="w-full md:w-1/2 bg-[#FAFAFA] flex flex-col justify-center p-8 lg:p-16 relative">
        <div className="max-w-md w-full mx-auto">
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <h2 className="text-3xl font-extrabold text-[#2C3E50] mb-3 tracking-tight">Chào mừng quay trở lại</h2>
            <p className="text-[#2C3E50] text-sm mb-8 font-medium tracking-wide">
              {authMethod === 'email' ? 'Nhập thông tin email để truy cập' : 'Sử dụng số điện thoại để đăng nhập an toàn'}
            </p>

            {/* Tabs */}
            <div className="flex p-1 bg-[#E3F2FD]/50 rounded-xl mb-8">
              <button
                onClick={() => setAuthMethod('email')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold rounded-lg transition-all ${authMethod === 'email' ? 'bg-white shadow-md text-[#006B75]' : 'text-[#2C3E50] hover:text-[#006B75]'
                  }`}
              >
                <Mail className="h-3.5 w-3.5" />
                Email
              </button>
              <button
                onClick={() => setAuthMethod('phone')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold rounded-lg transition-all ${authMethod === 'phone' ? 'bg-white shadow-md text-[#006B75]' : 'text-[#2C3E50] hover:text-[#006B75]'
                  }`}
              >
                <Phone className="h-3.5 w-3.5" />
                Số điện thoại
              </button>
            </div>

            <form className="space-y-6" onSubmit={handleLogin}>
              {authMethod === 'email' ? (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#2C3E50] tracking-widest uppercase">Email</label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                      className="w-full bg-white border border-[#D6E4E5] rounded-lg px-4 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-medium text-[#2C3E50]"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#2C3E50] tracking-widest uppercase">Số điện thoại</label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1 border-r border-slate-200 pr-2">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-[10px] font-bold text-slate-500">+84</span>
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0123 456 789"
                      required
                      className="w-full bg-white border border-[#D6E4E5] rounded-lg pl-16 pr-4 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-medium text-[#2C3E50]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-bold text-[#2C3E50] tracking-widest uppercase">Mật khẩu</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full bg-white border border-[#D6E4E5] rounded-lg px-4 py-3.5 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-medium text-[#2C3E50]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors outline-none"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className="relative flex items-center justify-center">
                    <input type="checkbox" className="peer appearance-none w-4 h-4 border border-slate-300 rounded focus:ring-2 focus:ring-sky-500/20 checked:bg-[#001f3f] checked:border-[#001f3f] transition-all cursor-pointer" />
                    <svg className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </div>
                  <span className="text-xs font-medium text-[#2C3E50] group-hover:text-slate-700 transition-colors">Ghi nhớ đăng nhập</span>
                </label>
                <Link href="/forgot-password" className="text-xs font-bold text-[#006B75] hover:text-[#005a63] transition-colors outline-none">
                  Quên mật khẩu?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-[#006B75] hover:bg-[#005a63] text-white py-3.5 rounded-lg font-bold text-sm transition-all shadow-md mt-6 disabled:opacity-70"
              >
                {loading ? 'Đang kiểm tra...' : 'Đăng nhập'}
                {!loading && <LogIn className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-8 mb-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-slate-200"></div>
              <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">Hoặc đăng nhập với</span>
              <div className="h-px flex-1 bg-slate-200"></div>
            </div>

            <div className="grid grid-cols-1">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="flex items-center justify-center gap-2 bg-white border border-[#D6E4E5] hover:bg-slate-50 py-3.5 rounded-lg text-xs font-bold text-[#2C3E50] transition-colors outline-none disabled:opacity-60 shadow-sm"
              >
                <Mail className="h-4 w-4 text-red-500" />
                {loading ? 'Đang chuyển hướng...' : 'Đăng nhập với Google'}
              </button>
            </div>

            <div className="mt-10 text-center">
              <p className="text-xs font-medium text-[#2C3E50]">
                Chưa có tài khoản?{' '}
                <Link href="/register" className="font-bold text-[#006B75] hover:text-[#005a63] transition-colors">
                  Đăng ký ngay
                </Link>
              </p>
            </div>

            <div className="absolute bottom-8 left-0 w-full px-8 lg:px-16 flex items-center justify-center gap-4 lg:gap-8 text-[9px] font-bold tracking-widest text-slate-400 uppercase">
              <a href="#" className="hover:text-slate-600 transition-colors">Chính sách bảo mật</a>
              <a href="#" className="hover:text-slate-600 transition-colors">Điều khoản dịch vụ</a>
              <a href="#" className="hover:text-slate-600 transition-colors">Hỗ trợ kỹ thuật</a>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  )
}
