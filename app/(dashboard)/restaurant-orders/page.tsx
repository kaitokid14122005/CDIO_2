'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Store,
  Truck,
  CheckCircle2,
  Clock,
  Waves,
  Snowflake,
  Phone,
  MapPin,
  QrCode,
  Copy,
  ExternalLink,
  Download,
  Printer,
  RefreshCcw,
  Fish,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { ApiService } from '@/services/api'
import type { Pond } from '@/models/types'
import type { RestaurantOrderRecord } from '@/lib/restaurant-order-store'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { BatchQrCode } from '@/components/trace/batch-qr-code'
import {
  copyBatchTraceLink,
  downloadQrElementAsPng,
  printBatchQrLabel,
} from '@/utils/qr-export'

const TIME_SLOT_LABELS: Record<string, string> = {
  morning_early: 'Sáng sớm (05:00 – 08:00)',
  before_lunch: 'Trước ca trưa (08:00 – 10:30)',
  before_dinner: 'Trước ca tối (14:00 – 16:30)',
}

const STATUS_META: Record<
  RestaurantOrderRecord['status'],
  { label: string; badgeCls: string }
> = {
  pending: {
    label: 'Chờ xác nhận',
    badgeCls: 'bg-amber-100 text-amber-800 hover:bg-amber-100',
  },
  confirmed: {
    label: 'Chuẩn bị kéo lưới',
    badgeCls: 'bg-blue-100 text-blue-800 hover:bg-blue-100',
  },
  delivering: {
    label: 'Đang vận chuyển lên Nhà hàng',
    badgeCls: 'bg-violet-100 text-violet-800 hover:bg-violet-100',
  },
  completed: {
    label: 'Đã bàn giao',
    badgeCls: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100',
  },
  cancelled: {
    label: 'Đã hủy',
    badgeCls: 'bg-slate-100 text-slate-600 hover:bg-slate-100',
  },
}

const formatDateVi = (iso?: string | null) => {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export default function RestaurantOrdersDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [orders, setOrders] = useState<RestaurantOrderRecord[]>([])
  const [ponds, setPonds] = useState<Pond[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('all')

  // Dispatch modal state
  const [dispatchOpen, setDispatchOpen] = useState(false)
  const [targetOrder, setTargetOrder] = useState<RestaurantOrderRecord | null>(null)
  const [dispatchPondId, setDispatchPondId] = useState('')
  const [actualWeight, setActualWeight] = useState('')
  const [actualSize, setActualSize] = useState('')
  const [unitPrice, setUnitPrice] = useState('145000')
  const [vehiclePlate, setVehiclePlate] = useState('')
  const [driverName, setDriverName] = useState('')
  const [driverPhone, setDriverPhone] = useState('')
  const [dispatchNote, setDispatchNote] = useState('')

  // QR label modal state
  const [qrOpen, setQrOpen] = useState(false)
  const [qrOrder, setQrOrder] = useState<RestaurantOrderRecord | null>(null)
  const qrBoxRef = useRef<HTMLDivElement>(null)

  const getAuthHeaders = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) throw new Error('Phiên đăng nhập đã hết hạn')
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }
  }

  const loadAll = useCallback(async () => {
    try {
      const headers = await getAuthHeaders()
      const [ordersRes, pondsData] = await Promise.all([
        fetch('/api/restaurants/orders', { headers, cache: 'no-store' }),
        ApiService.getPonds(),
      ])

      const payload = await ordersRes.json()
      if (ordersRes.ok) {
        setOrders(payload.orders || [])
      }
      setPonds(pondsData)
    } catch (err) {
      console.error('Failed to load restaurant orders:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleQuickAction = async (
    orderId: string,
    action: 'confirm' | 'cancel' | 'complete'
  ) => {
    setActing(true)
    try {
      const headers = await getAuthHeaders()
      const res = await fetch('/api/restaurants/orders', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ orderId, action }),
      })
      const payload = await res.json()
      if (!res.ok) {
        toast.error(payload.error || 'Không thể cập nhật đơn hàng')
        return
      }
      toast.success(
        action === 'confirm'
          ? 'Đã xác nhận đơn với Nhà hàng'
          : action === 'complete'
          ? 'Đã chốt bàn giao thành công tại Nhà hàng'
          : 'Đã hủy đơn hàng'
      )
      await loadAll()
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi kết nối')
    } finally {
      setActing(false)
    }
  }

  const openDispatchDialog = (order: RestaurantOrderRecord) => {
    setTargetOrder(order)
    const fallbackPond =
      ponds.find((p) => p.id === order.pond_id) ??
      ponds.find((p) => p.status === 'active') ??
      ponds[0]
    setDispatchPondId(fallbackPond?.id || '')
    setActualWeight(String(order.requested_weight_kg || 100))
    setActualSize(String(order.target_size || 20))
    setUnitPrice('145000')
    setVehiclePlate('')
    setDriverName('')
    setDriverPhone('')
    setDispatchNote(
      order.transport_mode === 'oxygen_tank'
        ? 'Đã bơm oxy tinh khiết DO > 7.0 mg/L lên bồn xe, cá bơi khỏe đồng đều trước khi rời trại'
        : 'Đã ướp đá vảy tiêu chuẩn 0–4°C và niêm phong thùng bảo ôn xuất trại'
    )
    setDispatchOpen(true)
  }

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetOrder) return
    if (!dispatchPondId) {
      toast.error('Vui lòng chọn ao nuôi xuất hàng')
      return
    }

    setActing(true)
    try {
      const headers = await getAuthHeaders()
      const res = await fetch('/api/restaurants/orders', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          orderId: targetOrder.id,
          action: 'dispatch',
          pondId: dispatchPondId,
          actualWeightKg: Number(actualWeight),
          actualSize: Number(actualSize),
          unitPrice: Number(unitPrice),
          vehiclePlate,
          driverName,
          driverPhone,
          dispatchNote,
        }),
      })
      const payload = await res.json()
      if (!res.ok) {
        toast.error(payload.error || 'Không thể xuất xe vận chuyển')
        return
      }

      toast.success(
        `Đã xuất ao & khởi tạo mã lô QR ${payload.batchCode} vận chuyển lên ${targetOrder.restaurant_name}!`
      )
      setDispatchOpen(false)
      await loadAll()

      if (payload.data) {
        setQrOrder(payload.data as RestaurantOrderRecord)
        setQrOpen(true)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi kết nối khi điều phối xe')
    } finally {
      setActing(false)
    }
  }

  const copyRestaurantPortalLink = async () => {
    const url = `${window.location.origin}/restaurants`
    await navigator.clipboard.writeText(url)
    toast.success(`Đã sao chép link cổng đặt hàng gửi cho Nhà hàng: ${url}`)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-72" />
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  const pendingCount = orders.filter((o) => o.status === 'pending').length
  const confirmedCount = orders.filter((o) => o.status === 'confirmed').length
  const deliveringCount = orders.filter((o) => o.status === 'delivering').length
  const completedOrders = orders.filter((o) => o.status === 'completed')
  const deliveredKg = completedOrders.reduce(
    (sum, o) => sum + Number(o.requested_weight_kg || 0),
    0
  )

  const filteredOrders =
    statusFilter === 'all'
      ? orders
      : orders.filter((o) => o.status === statusFilter)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Đơn Nhà hàng &amp; Điều phối Vận chuyển
          </h1>
          <p className="text-muted-foreground">
            Nhận yêu cầu từ các nhà hàng thủy sản, kéo lưới xuất ao và điều xe sục oxy / đá lạnh giao tận bếp
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={copyRestaurantPortalLink}>
            <Copy className="mr-1.5 h-4 w-4" />
            Copy link gửi Nhà hàng
          </Button>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/restaurants" target="_blank">
              <ExternalLink className="mr-1.5 h-4 w-4" />
              Mở trang Đặt hàng Nhà hàng
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={loadAll}>
            <RefreshCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 4 Thẻ KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Đơn mới từ Nhà hàng</CardDescription>
            <CardTitle className="text-2xl text-amber-600">{pendingCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Chờ chủ trại xác nhận lịch kéo lưới
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Chuẩn bị xuất ao</CardDescription>
            <CardTitle className="text-2xl text-blue-600">{confirmedCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Đã chốt đơn, chờ cân hàng &amp; lên xe
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Xe đang giao lên Nhà hàng</CardDescription>
            <CardTitle className="text-2xl text-violet-600">{deliveringCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Đã gắn mã QR truy xuất trên chuyến xe
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Đã bàn giao thành công</CardDescription>
            <CardTitle className="text-2xl text-emerald-600">
              {completedOrders.length}{' '}
              <span className="text-sm font-normal text-muted-foreground">
                ({deliveredKg.toLocaleString('vi-VN')} kg)
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Đã nghiệm thu nhập bể/bếp nhà hàng
          </CardContent>
        </Card>
      </div>

      {/* Bộ lọc trạng thái */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `Tất cả (${orders.length})` },
          { key: 'pending', label: `Chờ xác nhận (${pendingCount})` },
          { key: 'confirmed', label: `Chuẩn bị kéo lưới (${confirmedCount})` },
          { key: 'delivering', label: `Đang vận chuyển (${deliveringCount})` },
          { key: 'completed', label: `Đã bàn giao (${completedOrders.length})` },
        ].map((tab) => (
          <Button
            key={tab.key}
            size="sm"
            variant={statusFilter === tab.key ? 'default' : 'outline'}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Danh sách đơn đặt hàng từ Nhà hàng */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center space-y-3">
              <Store className="h-10 w-10 text-muted-foreground mx-auto opacity-50" />
              <div>
                <p className="font-medium">Chưa có đơn đặt hàng nào ở mục này</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Gửi link cổng đặt hàng <code>/restaurants</code> cho đối tác Nhà hàng để nhận đơn
                  trực tiếp về trại.
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/restaurants" target="_blank">
                  Tạo thử đơn từ góc nhìn Nhà hàng
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          filteredOrders.map((ord) => {
            const st = STATUS_META[ord.status]
            const linkedPond = ponds.find((p) => p.id === ord.pond_id)

            return (
              <Card key={ord.id} className="overflow-hidden">
                <CardContent className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono font-bold text-primary text-sm">
                          {ord.order_code}
                        </span>
                        <Badge className={st.badgeCls}>{st.label}</Badge>
                        <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium">
                          {ord.transport_mode === 'oxygen_tank' ? (
                            <>
                              <Waves className="h-3.5 w-3.5 text-teal-600" />
                              Xe sục Oxy sống
                            </>
                          ) : (
                            <>
                              <Snowflake className="h-3.5 w-3.5 text-sky-600" />
                              Ướp đá 0–4°C
                            </>
                          )}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <h3 className="font-bold text-base flex items-center gap-1.5">
                          <Store className="h-4 w-4 text-primary" />
                          {ord.restaurant_name}
                        </h3>
                        <span className="text-sm text-muted-foreground">
                          Người nhận: <strong className="text-foreground">{ord.contact_name}</strong>
                        </span>
                        <a
                          href={`tel:${ord.contact_phone}`}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {ord.contact_phone}
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 text-foreground font-medium">
                          <Fish className="h-3.5 w-3.5 text-blue-500" />
                          {ord.species_name} · {Number(ord.requested_weight_kg).toLocaleString('vi-VN')} kg
                          {ord.target_size ? ` (Size ${ord.target_size} con/kg)` : ''}
                        </span>
                        {linkedPond || ord.pond_label ? (
                          <span>
                            Ao yêu cầu:{' '}
                            <strong>
                              {linkedPond
                                ? `${linkedPond.name} (${linkedPond.code})`
                                : ord.pond_label}
                            </strong>
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-amber-500" />
                          Cần nhận: {formatDateVi(ord.needed_at)} ·{' '}
                          {TIME_SLOT_LABELS[ord.time_slot || ''] || ord.time_slot || 'Theo hẹn'}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                        <span>Giao tới: {ord.delivery_address}</span>
                      </p>

                      {ord.notes ? (
                        <p className="text-xs bg-muted/50 rounded-lg px-3 py-1.5 text-muted-foreground">
                          <strong>Ghi chú từ bếp:</strong> {ord.notes}
                        </p>
                      ) : null}

                      {ord.vehicle_plate || ord.driver_name ? (
                        <p className="text-xs text-violet-700 dark:text-violet-400 font-medium flex items-center gap-1.5">
                          <Truck className="h-3.5 w-3.5" />
                          <span>
                            Chuyến xe:{' '}
                            {[
                              ord.vehicle_plate ? `Biển số ${ord.vehicle_plate}` : null,
                              ord.driver_name ? `Tài xế ${ord.driver_name}` : null,
                              ord.driver_phone ? `(${ord.driver_phone})` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </p>
                      ) : null}

                      {ord.status === 'completed' && ord.receiver_confirmed_by ? (
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            Nghiệm thu bởi {ord.receiver_confirmed_by}:{' '}
                            {ord.receiver_condition_note || 'Đạt chuẩn'}
                          </span>
                        </p>
                      ) : null}
                    </div>

                    {/* Cột nút thao tác điều phối */}
                    <div className="flex flex-wrap lg:flex-col items-stretch gap-2 shrink-0 min-w-[200px]">
                      {ord.status === 'pending' ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleQuickAction(ord.id, 'confirm')}
                            disabled={acting}
                          >
                            Xác nhận nhận đơn
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openDispatchDialog(ord)}
                            disabled={acting}
                          >
                            <Truck className="mr-1.5 h-3.5 w-3.5" />
                            Xuất ao &amp; Giao ngay
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleQuickAction(ord.id, 'cancel')}
                            disabled={acting}
                          >
                            Từ chối đơn
                          </Button>
                        </>
                      ) : null}

                      {ord.status === 'confirmed' ? (
                        <Button
                          size="sm"
                          onClick={() => openDispatchDialog(ord)}
                          disabled={acting}
                        >
                          <Truck className="mr-1.5 h-4 w-4" />
                          Kéo lưới &amp; Xuất xe giao
                        </Button>
                      ) : null}

                      {ord.batch_code ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => {
                              setQrOrder(ord)
                              setQrOpen(true)
                            }}
                          >
                            <QrCode className="mr-1.5 h-3.5 w-3.5" />
                            Tem QR
                          </Button>
                          <Button size="sm" variant="outline" asChild>
                            <Link
                              href={`/trace/${encodeURIComponent(ord.batch_code)}`}
                              target="_blank"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </div>
                      ) : null}

                      {ord.status === 'delivering' ? (
                        <Button
                          size="sm"
                          variant="default"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => handleQuickAction(ord.id, 'complete')}
                          disabled={acting}
                        >
                          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                          Chốt đã giao tới bếp
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Modal: Kéo lưới xuất ao & Điều xe vận chuyển lên Nhà hàng */}
      <Dialog open={dispatchOpen} onOpenChange={setDispatchOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Xuất ao &amp; Điều xe vận chuyển lên {targetOrder?.restaurant_name}
            </DialogTitle>
            <DialogDescription>
              Hệ thống sẽ tự động ghi nhận Thu hoạch, sinh Mã lô QR truy xuất và mở hành trình vận
              chuyển cho đơn <strong>{targetOrder?.order_code}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDispatchSubmit} className="space-y-4 py-2">
            <div className="grid gap-1.5">
              <Label>Chọn ao xuất hàng *</Label>
              <Select value={dispatchPondId} onValueChange={setDispatchPondId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn ao nuôi" />
                </SelectTrigger>
                <SelectContent>
                  {ponds.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.code}) {p.species?.name ? `— ${p.species.name}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="dp-weight">Khối lượng xuất (kg) *</Label>
                <Input
                  id="dp-weight"
                  type="number"
                  required
                  min="1"
                  value={actualWeight}
                  onChange={(e) => setActualWeight(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="dp-size">Size thực tế (con/kg) *</Label>
                <Input
                  id="dp-size"
                  type="number"
                  required
                  min="1"
                  value={actualSize}
                  onChange={(e) => setActualSize(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="dp-price">Giá sỉ nội bộ (đ/kg)</Label>
                <Input
                  id="dp-price"
                  type="number"
                  min="0"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground -mt-2">
              * Đơn giá bán sỉ chỉ dùng để tính Báo cáo Doanh thu nội bộ của trại, hoàn toàn không
              hiển thị trên mã QR giao cho nhà hàng &amp; thực khách.
            </p>

            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="dp-plate">Biển số xe giao</Label>
                <Input
                  id="dp-plate"
                  placeholder="VD: 43C-168.88"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="dp-driver">Tên tài xế</Label>
                <Input
                  id="dp-driver"
                  placeholder="VD: Anh Tuấn"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="dp-phone">SĐT tài xế</Label>
                <Input
                  id="dp-phone"
                  placeholder="VD: 0914..."
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="dp-note">Ghi chú kỹ thuật vận chuyển (sục oxy / đá lạnh)</Label>
              <Textarea
                id="dp-note"
                rows={2}
                value={dispatchNote}
                onChange={(e) => setDispatchNote(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDispatchOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={acting}>
                <Truck className="mr-1.5 h-4 w-4" />
                {acting ? 'Đang xuất lô...' : 'Xuất xe & Sinh mã QR'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Tem QR gửi Nhà hàng & Dán xe/bể */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center">
              Tem QR Giao Nhà Hàng
            </DialogTitle>
            <DialogDescription className="text-center">
              <span className="font-mono font-bold text-primary">
                {qrOrder?.batch_code}
              </span>{' '}
              · {qrOrder?.restaurant_name}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center py-3">
            <div
              ref={qrBoxRef}
              className="rounded-xl border-2 border-dashed p-5 bg-white"
            >
              {qrOrder?.batch_code ? (
                <BatchQrCode batchCode={qrOrder.batch_code} size={176} />
              ) : null}
            </div>
            <p className="mt-3 text-xs text-muted-foreground text-center">
              Bếp trưởng quét mã này khi xe tới để nghiệm thu, sau đó có thể đặt tại bể hải sản cho
              thực khách truy xuất nguồn gốc.
            </p>
          </div>

          <DialogFooter className="grid grid-cols-3 gap-2 sm:space-x-0">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (!qrOrder?.batch_code) return
                await copyBatchTraceLink(qrOrder.batch_code)
                toast.success('Đã sao chép link QR để gửi Zalo cho Bếp trưởng')
              }}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy link
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (!qrOrder?.batch_code) return
                await downloadQrElementAsPng(qrBoxRef.current, qrOrder.batch_code)
              }}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Tải QR
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (!qrOrder?.batch_code) return
                printBatchQrLabel(qrBoxRef.current, {
                  batchCode: qrOrder.batch_code,
                  species: qrOrder.species_name,
                  weightKg: qrOrder.requested_weight_kg,
                  averageSize: qrOrder.target_size,
                  harvestDate: qrOrder.dispatched_at || qrOrder.created_at,
                  farmName: `Giao tới: ${qrOrder.restaurant_name}`,
                  farmPhone: qrOrder.contact_phone,
                })
              }}
            >
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              In phiếu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
