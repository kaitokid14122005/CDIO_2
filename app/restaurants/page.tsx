'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Fish,
  Waves,
  Truck,
  Snowflake,
  ShieldCheck,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  Search,
  QrCode,
  Store,
  Sparkles,
  Droplets,
  Thermometer,
  ArrowLeft,
  Loader2,
  Send,
  ExternalLink,
} from 'lucide-react'

type SupplyPond = {
  id: string
  farm_user_id: string | null
  code: string
  name: string
  area_m2: number | null
  species_name: string
  scientific_name: string | null
  culture_days: number | null
  farm: {
    name: string
    address: string
    phone: string
    manager: string
  } | null
  latest_iot: {
    ph: number
    do: number
    temperature: number
    salinity: number
    measured_at: string
  } | null
}

type TrackedOrder = {
  id: string
  order_code: string
  species_name: string
  restaurant_name: string
  contact_name: string
  contact_phone: string
  delivery_address: string
  requested_weight_kg: number
  target_size: number | null
  transport_mode: 'oxygen_tank' | 'ice_chilled'
  needed_at: string
  time_slot: string | null
  status: 'pending' | 'confirmed' | 'delivering' | 'completed' | 'cancelled'
  batch_code: string | null
  driver_name: string | null
  driver_phone: string | null
  vehicle_plate: string | null
  dispatch_note: string | null
  delivered_at: string | null
  created_at: string
}

const TIME_SLOTS: Record<string, string> = {
  morning_early: 'Sáng sớm (05:00 – 08:00 · Phục vụ nhập bể sớm)',
  before_lunch: 'Trước ca trưa (08:00 – 10:30 · Tiệc trưa)',
  before_dinner: 'Trước ca tối (14:00 – 16:30 · Tiệc tối)',
}

const ORDER_STATUS_BADGE: Record<
  TrackedOrder['status'],
  { label: string; cls: string }
> = {
  pending: {
    label: 'Chờ chủ trại xác nhận',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  confirmed: {
    label: 'Trại đã nhận đơn · Chuẩn bị kéo lưới',
    cls: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  delivering: {
    label: 'Xe đang vận chuyển lên Nhà hàng',
    cls: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  completed: {
    label: 'Đã bàn giao tới Nhà hàng',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  cancelled: {
    label: 'Đã hủy',
    cls: 'bg-red-50 text-red-600 border-red-200',
  },
}

function RestaurantPortalContent() {
  const searchParams = useSearchParams()
  const preselectedSpecies = searchParams.get('species') || ''

  const [ponds, setPonds] = useState<SupplyPond[]>([])
  const [speciesList, setSpeciesList] = useState<string[]>([])
  const [defaultFarmUserId, setDefaultFarmUserId] = useState<string | null>(null)
  const [loadingCatalog, setLoadingCatalog] = useState(true)

  // Order form state
  const [selectedPondId, setSelectedPondId] = useState<string>('')
  const [farmUserId, setFarmUserId] = useState<string | null>(null)
  const [speciesName, setSpeciesName] = useState<string>(preselectedSpecies)
  const [restaurantName, setRestaurantName] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [requestedWeightKg, setRequestedWeightKg] = useState('100')
  const [targetSize, setTargetSize] = useState('20')
  const [transportMode, setTransportMode] = useState<'oxygen_tank' | 'ice_chilled'>(
    'oxygen_tank'
  )
  const [neededDate, setNeededDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86_400_000)
    return tomorrow.toISOString().slice(0, 10)
  })
  const [timeSlot, setTimeSlot] = useState('before_lunch')
  const [notes, setNotes] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [createdOrder, setCreatedOrder] = useState<TrackedOrder | null>(null)

  // Order lookup state
  const [lookupQuery, setLookupQuery] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const [trackedOrders, setTrackedOrders] = useState<TrackedOrder[]>([])
  const [lookupSearched, setLookupSearched] = useState(false)

  useEffect(() => {
    fetch('/api/restaurants/catalog')
      .then((r) => r.json())
      .then((data) => {
        const loadedPonds: SupplyPond[] = data.ponds || []
        const loadedSpecies: string[] = data.species || []
        setPonds(loadedPonds)
        setSpeciesList(loadedSpecies)
        const defUid = data.defaultFarm?.user_id || loadedPonds[0]?.farm_user_id || null
        setDefaultFarmUserId(defUid)
        setFarmUserId(defUid)

        if (preselectedSpecies) {
          setSpeciesName(preselectedSpecies)
          const matchingPond = loadedPonds.find(
            (p) => p.species_name.toLowerCase() === preselectedSpecies.toLowerCase()
          )
          if (matchingPond) {
            setSelectedPondId(matchingPond.id)
            setFarmUserId(matchingPond.farm_user_id)
          }
        } else if (loadedPonds[0]) {
          setSelectedPondId(loadedPonds[0].id)
          setSpeciesName(loadedPonds[0].species_name)
          setFarmUserId(loadedPonds[0].farm_user_id)
        } else if (loadedSpecies[0]) {
          setSpeciesName(loadedSpecies[0])
        }
      })
      .catch((err) => console.error('Failed to fetch catalog:', err))
      .finally(() => setLoadingCatalog(false))
  }, [preselectedSpecies])

  const handleSelectPond = (pond: SupplyPond) => {
    setSelectedPondId(pond.id)
    setSpeciesName(pond.species_name)
    setFarmUserId(pond.farm_user_id || defaultFarmUserId)
  }

  const handleLookup = useCallback(async (codeOrPhone?: string) => {
    const q = (codeOrPhone ?? lookupQuery).trim()
    if (!q) return
    setLookupLoading(true)
    setLookupSearched(true)
    try {
      const res = await fetch(`/api/restaurants/orders?lookup=${encodeURIComponent(q)}`, {
        cache: 'no-store',
      })
      const payload = await res.json()
      setTrackedOrders(payload.orders || [])
    } catch {
      setTrackedOrders([])
    } finally {
      setLookupLoading(false)
    }
  }, [lookupQuery])

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (
      !restaurantName.trim() ||
      !contactName.trim() ||
      !contactPhone.trim() ||
      !deliveryAddress.trim() ||
      !speciesName.trim() ||
      Number(requestedWeightKg) <= 0
    ) {
      setFormError('Vui lòng nhập đầy đủ thông tin nhà hàng, SĐT, địa chỉ và khối lượng cần đặt.')
      return
    }

    setSubmitting(true)
    try {
      const chosenPond = ponds.find((p) => p.id === selectedPondId)
      const res = await fetch('/api/restaurants/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmUserId: chosenPond?.farm_user_id || farmUserId || defaultFarmUserId,
          pondId: chosenPond?.id || null,
          pondLabel: chosenPond ? `${chosenPond.name} (${chosenPond.code})` : null,
          speciesName: speciesName.trim(),
          restaurantName: restaurantName.trim(),
          contactName: contactName.trim(),
          contactPhone: contactPhone.trim(),
          deliveryAddress: deliveryAddress.trim(),
          requestedWeightKg: Number(requestedWeightKg),
          targetSize: Number(targetSize) || null,
          transportMode,
          neededAt: neededDate ? new Date(`${neededDate}T08:00:00`).toISOString() : undefined,
          timeSlot,
          notes,
        }),
      })

      const payload = await res.json()
      if (!res.ok) {
        setFormError(payload.error || 'Không thể tạo đơn đặt hàng')
        return
      }

      const order = payload.data as TrackedOrder
      setCreatedOrder(order)
      setLookupQuery(order.order_code)
      setTrackedOrders([order])
      setLookupSearched(true)
    } catch {
      setFormError('Lỗi kết nối mạng, vui lòng thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#002855] via-teal-800 to-teal-600 text-white px-4 pt-8 pb-16 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/5" />

        <div className="relative mx-auto max-w-6xl">
          <div className="flex items-center justify-between mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-teal-100 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Trang chủ AquaTrace
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-white/15 hover:bg-white/25 px-4 py-1.5 text-xs font-semibold backdrop-blur-sm transition-colors"
            >
              Dành cho Chủ trại
            </Link>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-400/20 border border-teal-300/30 px-3 py-1 text-xs font-semibold text-teal-100">
                <Store className="h-3.5 w-3.5" />
                Kết nối Trực tiếp Trại nuôi &harr; Nhà hàng Thủy sản (Farm-to-Table)
              </div>
              <h1 className="text-2xl md:text-4xl font-bold tracking-tight flex items-center gap-2.5">
                Đặt Thủy Sản Tươi Sống Từ Ao Nuôi
                <Sparkles className="h-6 w-6 text-amber-300 shrink-0" />
              </h1>
              <p className="text-teal-100 text-sm md:text-base max-w-2xl">
                Chọn trực tiếp từ các ao nuôi giám sát nước IoT 24/7, không dư lượng kháng sinh.
                Chủ trại kéo lưới theo yêu cầu và vận chuyển xe sục oxy sống thẳng lên bể nhà hàng.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="mx-auto max-w-6xl px-4 -mt-8 grid gap-6 lg:grid-cols-12">
        {/* Cột trái (7 cols): Ao sẵn sàng cung ứng + Tra cứu tiến độ xe giao */}
        <div className="lg:col-span-7 space-y-6">
          {/* Danh sách ao đang nuôi đạt chuẩn IoT */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  <Waves className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Nguồn ao nuôi sẵn sàng xuất cho Nhà hàng
                  </h2>
                  <p className="text-xs text-slate-500">
                    Bấm chọn ao để yêu cầu chủ trại kéo lưới &amp; vận chuyển lên bếp
                  </p>
                </div>
              </div>
            </div>

            {loadingCatalog ? (
              <div className="flex items-center justify-center py-10 text-slate-400 gap-2 text-sm">
                <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
                <span>Đang tải dữ liệu ao nuôi &amp; cảm biến IoT...</span>
              </div>
            ) : ponds.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                Hiện chưa có ao công khai trên danh mục. Bạn vẫn có thể điền yêu cầu loài thủy sản
                cần lấy ở biểu mẫu bên phải để chủ trại sắp xếp.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {ponds.map((pond) => {
                  const isSelected = selectedPondId === pond.id
                  return (
                    <button
                      key={pond.id}
                      type="button"
                      onClick={() => handleSelectPond(pond)}
                      className={`text-left rounded-xl border-2 p-4 transition-all ${
                        isSelected
                          ? 'border-teal-500 bg-teal-50/50 shadow-sm'
                          : 'border-slate-100 bg-slate-50/60 hover:border-teal-200 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <Fish className="h-4 w-4 text-teal-600 shrink-0" />
                          <span className="font-bold text-slate-900 text-sm">
                            {pond.species_name}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isSelected
                              ? 'bg-teal-600 text-white'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {isSelected ? 'Đang chọn' : 'Sẵn sàng'}
                        </span>
                      </div>

                      <p className="text-xs font-medium text-slate-700">
                        Ao: {pond.name} ({pond.code})
                        {pond.culture_days ? ` · ${pond.culture_days} ngày nuôi` : ''}
                      </p>

                      {pond.farm ? (
                        <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 text-rose-400 shrink-0" />
                          {pond.farm.name} — {pond.farm.address}
                        </p>
                      ) : null}

                      {pond.latest_iot ? (
                        <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 border border-slate-200/80">
                            <Droplets className="h-3 w-3 text-teal-500" />
                            pH {pond.latest_iot.ph.toFixed(1)}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 border border-slate-200/80">
                            <Waves className="h-3 w-3 text-sky-500" />
                            DO {pond.latest_iot.do.toFixed(1)} mg/L
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 border border-slate-200/80">
                            <Thermometer className="h-3 w-3 text-amber-500" />
                            {pond.latest_iot.temperature.toFixed(1)}°C
                          </span>
                        </div>
                      ) : (
                        <div className="mt-3 pt-2 border-t border-slate-200/70 flex items-center gap-1.5 text-[11px] text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Đạt chuẩn an toàn sinh học</span>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Tra cứu tiến độ chuyến hàng vận chuyển lên Nhà hàng */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Theo dõi chuyến xe vận chuyển lên Nhà hàng
                </h2>
                <p className="text-xs text-slate-500">
                  Nhập Mã đơn đặt (VD: RO-202612-XXXX) hoặc Số điện thoại nhà hàng để xem tiến độ
                  &amp; mã QR lô cá
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
                  placeholder="Nhập mã đơn RO-... hoặc SĐT nhà hàng"
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm outline-none focus:border-teal-500"
                />
              </div>
              <button
                type="button"
                onClick={() => handleLookup()}
                disabled={lookupLoading}
                className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {lookupLoading ? 'Đang tìm...' : 'Tra cứu'}
              </button>
            </div>

            {lookupSearched && trackedOrders.length === 0 && !lookupLoading ? (
              <p className="text-xs text-slate-500 text-center py-4">
                Không tìm thấy đơn hàng khớp với mã hoặc số điện thoại này.
              </p>
            ) : null}

            {trackedOrders.length > 0 ? (
              <div className="space-y-3">
                {trackedOrders.map((ord) => {
                  const st = ORDER_STATUS_BADGE[ord.status]
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-teal-700">
                            {ord.order_code}
                          </span>
                          <span className="text-xs text-slate-500">· {ord.restaurant_name}</span>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-700">
                        <div>
                          <strong>Mặt hàng:</strong> {ord.species_name} ·{' '}
                          {ord.requested_weight_kg} kg
                          {ord.target_size ? ` (Size ${ord.target_size} con/kg)` : ''}
                        </div>
                        <div>
                          <strong>Vận chuyển:</strong>{' '}
                          {ord.transport_mode === 'oxygen_tank'
                            ? 'Xe bồn sục Oxy (Giao sống)'
                            : 'Thùng bảo ôn ướp đá 0–4°C'}
                        </div>
                      </div>

                      {ord.vehicle_plate || ord.driver_name ? (
                        <div className="rounded-lg bg-white border border-violet-200 px-3 py-2 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <strong>Thông tin xe giao:</strong>{' '}
                            {[
                              ord.vehicle_plate ? `Biển số ${ord.vehicle_plate}` : null,
                              ord.driver_name ? `Tài xế ${ord.driver_name}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          {ord.driver_phone ? (
                            <a
                              href={`tel:${ord.driver_phone}`}
                              className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                            >
                              <Phone className="h-3 w-3" />
                              {ord.driver_phone}
                            </a>
                          ) : null}
                        </div>
                      ) : null}

                      {ord.batch_code ? (
                        <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80">
                          <span className="text-xs text-slate-600">
                            Mã lô QR truy xuất:{' '}
                            <strong className="font-mono text-teal-700">{ord.batch_code}</strong>
                          </span>
                          <Link
                            href={`/trace/${encodeURIComponent(ord.batch_code)}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            {ord.status === 'delivering'
                              ? 'Mở hồ sơ QR & Nghiệm thu nhận hàng'
                              : 'Xem hồ sơ truy xuất QR'}
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ) : null}
          </div>
        </div>

        {/* Cột phải (5 cols): Phiếu đặt chuyến hàng Nhà hàng */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-lg shadow-slate-200/50 space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-lg">
                  Phiếu đặt hàng Nhà hàng
                </h2>
                <p className="text-xs text-slate-500">
                  Chủ trại sẽ kéo lưới theo đơn &amp; vận chuyển tận bếp/bể chứa
                </p>
              </div>
            </div>

            {createdOrder ? (
              <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span>Đã gửi yêu cầu tới Chủ trại thành công!</span>
                </div>
                <p className="text-xs text-emerald-900">
                  Mã đơn của nhà hàng:{' '}
                  <strong className="font-mono text-sm bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {createdOrder.order_code}
                  </strong>
                </p>
                <p className="text-xs text-slate-600">
                  Khi chủ trại xuất xe, mã QR truy xuất lô cá sẽ hiển thị ngay ở khung{' '}
                  <strong>Theo dõi chuyến xe</strong> bên trái để bếp trưởng nghiệm thu.
                </p>
                <button
                  type="button"
                  onClick={() => setCreatedOrder(null)}
                  className="text-xs font-semibold text-teal-700 hover:underline pt-1"
                >
                  + Tạo thêm đơn đặt hàng mới
                </button>
              </div>
            ) : null}

            <form onSubmit={handleSubmitOrder} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên Nhà hàng / Chuỗi ẩm thực *
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: Nhà hàng Hải sản Biển Đông"
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Người nhận / Bếp trưởng *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Anh Minh (Bếp trưởng)"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="VD: 0905123456"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Địa chỉ giao tới Nhà hàng *
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: 168 Võ Nguyên Giáp, Quận Sơn Trà, Đà Nẵng"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Loài thủy sản cần lấy *
                  </label>
                  {speciesList.length > 0 ? (
                    <select
                      value={speciesName}
                      onChange={(e) => setSpeciesName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 bg-white"
                    >
                      {speciesList.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="VD: Cá tra / Tôm thẻ"
                      value={speciesName}
                      onChange={(e) => setSpeciesName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Khối lượng cần (kg) *
                  </label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    required
                    value={requestedWeightKg}
                    onChange={(e) => setRequestedWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Yêu cầu Size (con/kg)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="VD: 20"
                    value={targetSize}
                    onChange={(e) => setTargetSize(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ngày cần giao *
                  </label>
                  <input
                    type="date"
                    required
                    value={neededDate}
                    onChange={(e) => setNeededDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Khung giờ nhà hàng nhận hàng
                </label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 bg-white"
                >
                  {Object.entries(TIME_SLOTS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hình thức vận chuyển lên Nhà hàng *
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTransportMode('oxygen_tank')}
                    className={`rounded-xl border-2 p-3 text-left transition-all ${
                      transportMode === 'oxygen_tank'
                        ? 'border-teal-500 bg-teal-50 text-teal-900'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs mb-1">
                      <Waves className="h-4 w-4 text-teal-600" />
                      <span>Xe sục Oxy sống</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Cá/tôm bơi khỏe thả trực tiếp vào bể kính nhà hàng
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTransportMode('ice_chilled')}
                    className={`rounded-xl border-2 p-3 text-left transition-all ${
                      transportMode === 'ice_chilled'
                        ? 'border-sky-500 bg-sky-50 text-sky-900'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs mb-1">
                      <Snowflake className="h-4 w-4 text-sky-600" />
                      <span>Ướp đá lạnh 0–4°C</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Thùng bảo ôn niêm phong phục vụ bếp sơ chế ngay
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ghi chú thêm cho Chủ trại
                </label>
                <textarea
                  rows={2}
                  placeholder="VD: Chọn cá đều size phục vụ tiệc cưới 30 bàn, gọi trước 30 phút khi xe gần tới bếp..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>

              {formError ? (
                <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  {formError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white py-3 px-4 text-sm font-bold shadow-md shadow-teal-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang gửi đơn về trang trại...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Gửi yêu cầu Chủ trại vận chuyển lên
                  </>
                )}
              </button>

              <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1">
                <Clock className="h-3 w-3" />
                Mỗi chuyến giao đều đi kèm mã QR truy xuất nguồn gốc gắn tại bể hải sản nhà hàng
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function RestaurantOrderPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
          Đang tải cổng đặt hàng Nhà hàng...
        </div>
      }
    >
      <RestaurantPortalContent />
    </Suspense>
  )
}
