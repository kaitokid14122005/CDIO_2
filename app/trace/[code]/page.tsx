'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  Camera,
  CameraOff,
  Fish,
  Waves,
  QrCode,
  Search,
  AlertTriangle,
  Loader2,
  Sparkles,
  WifiOff,
} from 'lucide-react'
import { SearchInput } from '@/components/trace/search-input'
import { BatchResult } from '@/components/trace/batch-result'
import { QrScanner } from '@/components/trace/qr-scanner'
import { fetchPublicBatchTrace, type PublicBatchTrace } from '@/services/trace.service'

export default function PublicTracePage() {
  const params = useParams()
  const router = useRouter()
  const [batch, setBatch] = useState<PublicBatchTrace | null>(null)
  const [loading, setLoading] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState(false)
  const [showScanner, setShowScanner] = useState(false)

  const search = useCallback(async (code: string) => {
    if (!code.trim()) return
    setLoading(true)
    setNotFound(false)
    setError(false)
    setBatch(null)
    try {
      const data = await fetchPublicBatchTrace(code)
      if (!data) {
        setBatch(null)
        setNotFound(true)
      } else {
        setBatch(data)
        setShowScanner(false)
      }
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleSearch = useCallback((code: string) => {
    if (!code.trim()) return
    const currentCode = String(params.code || '')
    if (code.trim().toUpperCase() !== currentCode.toUpperCase()) {
      router.push(`/trace/${encodeURIComponent(code.trim())}`)
    } else {
      search(code)
    }
  }, [params.code, router, search])

  useEffect(() => {
    const code = String(params.code || '')
    if (code) search(code)
  }, [params.code, search])

  return (
    <div className="min-h-screen bg-gray-50 pb-12">

      {/* ── Top Header Banner ── */}
      <div className="bg-gradient-to-r from-teal-600 via-teal-500 to-cyan-500 px-4 pt-10 pb-16 relative overflow-hidden">
        {/* decorative circles */}
        <div className="pointer-events-none absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute top-4 left-1/2 h-20 w-20 rounded-full bg-white/5" />

        <div className="relative mx-auto max-w-2xl flex items-center justify-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-lg">
            <Fish className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-2xl text-white tracking-tight flex items-center gap-2">
              AquaTrace
              <Sparkles className="h-5 w-5 text-yellow-300" />
            </h1>
            <p className="text-teal-100 text-sm flex items-center gap-1.5 mt-0.5">
              <Waves className="h-3.5 w-3.5" />
              Truy xuất nguồn gốc thủy sản
            </p>
          </div>
        </div>
      </div>

      {/* ── Main Content — pulled up over header ── */}
      <div className="mx-auto max-w-2xl px-4 -mt-8 space-y-4">

        {/* ── Search + Scanner card ── */}
        <div className="mt-[35px] rounded-2xl bg-white border border-gray-100 p-5 shadow-lg shadow-gray-200/60 space-y-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50">
              <Search className="h-3.5 w-3.5 text-teal-600" />
            </div>
            <p className="text-sm font-semibold text-gray-800">Tra cứu lô hàng</p>
          </div>

          <SearchInput
            defaultValue={String(params.code || '')}
            loading={loading}
            onSearch={handleSearch}
            variant="white"
          />

          {/* divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-100" />
            <span className="text-xs text-gray-400 font-medium">HOẶC</span>
            <div className="flex-1 h-px bg-gray-100" />
          </div>

          {/* Toggle QR Scanner button */}
          <button
            type="button"
            onClick={() => setShowScanner((prev) => !prev)}
            className={`group relative w-full overflow-hidden rounded-xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2.5
              ${showScanner
                ? 'border-red-200 bg-red-50 text-red-500 hover:bg-red-100'
                : 'border-teal-200 bg-teal-50 text-teal-600 hover:bg-teal-100 hover:border-teal-300'
              }`}
          >
            {/* shimmer */}
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/40 to-transparent" />

            {showScanner ? (
              <>
                <CameraOff className="h-4 w-4" />
                Tắt quét QR
              </>
            ) : (
              <>
                <QrCode className="h-5 w-5" />
                Quét mã QR bằng camera
                <Camera className="h-4 w-4 opacity-60" />
              </>
            )}
          </button>

          {/* Scanner area */}
          {showScanner && (
            <div className="rounded-2xl border-2 border-teal-100 bg-teal-50/50 p-4 animate-in slide-in-from-top-2 fade-in duration-300">
              <QrScanner
                onResult={(code) => {
                  setShowScanner(false)
                  handleSearch(code)
                }}
              />
            </div>
          )}
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div className="flex items-center justify-center gap-3 rounded-2xl bg-white border border-gray-100 px-6 py-8 shadow-sm animate-in fade-in duration-300">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50">
              <Loader2 className="h-5 w-5 text-teal-500 animate-spin" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">Đang tìm kiếm...</p>
              <p className="text-xs text-gray-400 mt-0.5">Đang tải dữ liệu lô hàng</p>
            </div>
          </div>
        )}

        {/* ── Not Found ── */}
        {notFound && !loading && (
          <div className="flex items-center gap-4 rounded-2xl border border-red-100 bg-red-50 px-5 py-5 shadow-sm animate-in fade-in duration-300">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-600">Không tìm thấy lô hàng</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Vui lòng kiểm tra lại mã lô hàng và thử lại.
              </p>
            </div>
          </div>
        )}

        {/* ── Network Error ── */}
        {error && !loading && (
          <div className="flex items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-5 shadow-sm animate-in fade-in duration-300">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100">
              <WifiOff className="h-5 w-5 text-amber-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-700">Lỗi kết nối mạng</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Không thể tải dữ liệu. Kiểm tra kết nối và thử lại.
              </p>
            </div>
          </div>
        )}

        {/* ── Result ── */}
        {batch && !loading && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <BatchResult batch={batch} variant="white" />
          </div>
        )}

        {/* ── Footer ── */}
        <p className="text-center text-xs text-gray-400 pt-2 pb-4">
          AquaTrace · Hệ thống truy xuất nguồn gốc thủy sản
        </p>
      </div>
    </div>
  )
}
