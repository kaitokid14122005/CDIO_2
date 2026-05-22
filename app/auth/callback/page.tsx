'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { AuthService } from '@/services/auth.service'

function AuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const handleAuth = async () => {
      const oauthError = searchParams.get('error_description') || searchParams.get('error')
      if (oauthError) {
        if (isMounted) setError(oauthError)
        return
      }

      // Check if we already have a session
      const { data: { session } } = await AuthService.getSession()
      if (session) {
        router.replace('/dashboard')
        return
      }
    }

    handleAuth()

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        router.replace('/dashboard')
      }
    })

    return () => {
      isMounted = false
      authListener.subscription.unsubscribe()
    }
  }, [router, searchParams])

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] px-6">
      <div className="w-full max-w-md rounded-xl border border-[#D6E4E5] bg-white p-6 text-center">
        {!error ? (
          <>
            <h1 className="text-lg font-bold text-[#2C3E50]">Đang hoàn tất quá trình xác thực...</h1>
            <p className="mt-2 text-sm text-slate-600">Vui lòng chờ trong giây lát.</p>
          </>
        ) : (
          <>
            <h1 className="text-lg font-bold text-red-700">Xác thực thất bại</h1>
            <p className="mt-2 text-sm text-slate-700">{error}</p>
            <button
              type="button"
              onClick={() => router.replace('/login')}
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#006B75] px-4 py-2 text-sm font-bold text-white hover:bg-[#005a63]"
            >
              Quay lại đăng nhập
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] px-6">
        <div className="w-full max-w-md rounded-xl border border-[#D6E4E5] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#2C3E50]">Đang hoàn tất quá trình xác thực...</h1>
          <p className="mt-2 text-sm text-slate-600">Vui lòng chờ trong giây lát.</p>
        </div>
      </div>
    }>
      <AuthCallbackContent />
    </Suspense>
  )
}
