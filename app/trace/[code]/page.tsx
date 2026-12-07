'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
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
  Store,
  Truck,
  CheckCircle2,
  Phone,
  ArrowRight,
  Snowflake,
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
  const [receiverName, setReceiverName] = useState('')
  const [conditionNote, setConditionNote] = useState(
    'Cá/tôm tươi khỏe, đủ khối lượng & đạt chuẩn nhập bếp nhà hàng'
  )
  const [confirmingReceipt, setConfirmingReceipt] = useState(false)
  const [receiptMsg, setReceiptMsg] = useState<string | null>(null)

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

  const handleConfirmRestaurantReceipt = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!batch || !receiverName.trim()) return
    setConfirmingReceipt(true)
    setReceiptMsg(null)
    try {
      const res = await fetch('/api/restaurants/confirm-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchCode: batch.batch_code,
          receiverName: receiverName.trim(),
          conditionNote: conditionNote.trim(),
        }),
      })
      if (res.ok) {
        setReceiptMsg('Đã ghi nhận nghiệm thu bàn giao lên trục hành trình lô hàng!')
        await search(batch.batch_code)
      }
    } finally {
      setConfirmingReceipt(false)
    }
  }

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
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Thẻ Vận chuyển & Nghiệm thu Nhà hàng (khi lô gắn với đơn Nhà hàng hoặc đang giao) */}
            {(batch.restaurant_delivery || batch.status === 'shipped') && (
              <div className="rounded-2xl border-2 border-teal-200 bg-white p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">
                        {batch.restaurant_delivery
                          ? `Chuyến hàng giao trực tiếp: ${batch.restaurant_delivery.restaurant_name}`
                          : 'Chuyến hàng đang vận chuyển bàn giao'}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {batch.restaurant_delivery
                          ? `Mã đơn ${batch.restaurant_delivery.order_code} · ${batch.restaurant_delivery.delivery_address}`
                          : 'Bếp trưởng / Người nhận có thể xác nhận nghiệm thu ngay khi xe tới'}
                      </p>
                    </div>
                  </div>

                  {batch.restaurant_delivery ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 border border-cyan-200 px-2.5 py-1 text-xs font-semibold text-cyan-800">
                      {batch.restaurant_delivery.transport_mode === 'oxygen_tank' ? (
                        <>
                          <Waves className="h-3.5 w-3.5" />
                          Xe sục Oxy sống
                        </>
                      ) : (
                        <>
                          <Snowflake className="h-3.5 w-3.5" />
                          Ướp đá lạnh 0–4°C
                        </>
                      )}
                    </span>
                  ) : null}
                </div>

                {batch.restaurant_delivery &&
                (batch.restaurant_delivery.vehicle_plate ||
                  batch.restaurant_delivery.driver_name) ? (
                  <div className="rounded-xl bg-gray-50 border border-gray-100 px-3.5 py-2.5 text-xs text-gray-700 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Truck className="h-4 w-4 text-teal-600" />
                      {[
                        batch.restaurant_delivery.vehicle_plate
                          ? `Xe ${batch.restaurant_delivery.vehicle_plate}`
                          : null,
                        batch.restaurant_delivery.driver_name
                          ? `Tài xế ${batch.restaurant_delivery.driver_name}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    {batch.restaurant_delivery.driver_phone ? (
                      <a
                        href={`tel:${batch.restaurant_delivery.driver_phone}`}
                        className="inline-flex items-center gap-1 font-semibold text-teal-600 hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {batch.restaurant_delivery.driver_phone}
                      </a>
                    ) : null}
                  </div>
                ) : null}

                {batch.status === 'delivered' ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-start gap-2.5 text-xs text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Đã nghiệm thu bàn giao tại Nhà hàng</p>
                      {batch.restaurant_delivery?.receiver_confirmed_by ? (
                        <p className="mt-0.5 text-emerald-700">
                          Xác nhận bởi: {batch.restaurant_delivery.receiver_confirmed_by} —{' '}
                          {batch.restaurant_delivery.receiver_condition_note}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleConfirmRestaurantReceipt}
                    className="rounded-xl bg-teal-50/60 border border-teal-100 p-3.5 space-y-2.5"
                  >
                    <p className="text-xs font-semibold text-teal-900">
                      Nghiệm thu khi xe tới bếp / bể nhà hàng:
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Tên Bếp trưởng / Người nhận *"
                        value={receiverName}
                        onChange={(e) => setReceiverName(e.target.value)}
                        className="rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500"
                      />
                      <input
                        type="text"
                        placeholder="Tình trạng cá/tôm lúc nhận"
                        value={conditionNote}
                        onChange={(e) => setConditionNote(e.target.value)}
                        className="rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={confirmingReceipt}
                      className="w-full rounded-lg bg-teal-600 hover:bg-teal-700 text-white py-2 px-3 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {confirmingReceipt
                        ? 'Đang xác nhận...'
                        : 'Nhà hàng xác nhận đã nhận đủ & đạt chuẩn'}
                    </button>
                    {receiptMsg ? (
                      <p className="text-xs text-emerald-700 font-medium">{receiptMsg}</p>
                    ) : null}
                  </form>
                )}
              </div>
            )}

            <BatchResult batch={batch} variant="white" />

            {/* CTA cho Nhà hàng muốn đặt chuyến hàng mới trực tiếp từ trại */}
            <div className="rounded-2xl bg-gradient-to-r from-[#002855] to-teal-700 p-5 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-200">
                  <Store className="h-3.5 w-3.5" />
                  Dành cho Nhà hàng Thủy sản &amp; Bếp tiệc
                </div>
                <p className="font-bold text-sm">
                  Cần đặt {batch.species !== '-' ? batch.species : 'thủy sản'} tươi sống vận chuyển
                  thẳng từ ao lên nhà hàng?
                </p>
                <p className="text-xs text-teal-100">
                  Đặt trực tiếp chủ trại kéo lưới &amp; giao xe sục oxy sống theo khung giờ bếp yêu cầu.
                </p>
              </div>
              <Link
                href={`/restaurants${
                  batch.species && batch.species !== '-'
                    ? `?species=${encodeURIComponent(batch.species)}`
                    : ''
                }`}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white text-[#002855] hover:bg-teal-50 px-4 py-2.5 text-xs font-bold shadow-sm transition-colors"
              >
                Đặt chuyến hàng
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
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
