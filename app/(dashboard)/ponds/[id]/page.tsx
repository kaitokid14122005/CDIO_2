'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Waves,
  Calendar,
  Fish,
  Ruler,
  Loader2,
  Edit2,
  Sparkles,
  Utensils,
  ShieldCheck,
  ShieldAlert,
  Scale,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { WaterParamsChart } from '@/components/ponds/water-params-chart'
import { ApiService } from '@/services/api'
import { supabase } from '@/lib/supabase'
import { computeSmartPondAdvice } from '@/utils/smart-pond-advisor'
import type {
  Pond,
  WaterParameter,
  FeedingLog,
  PondStatus,
  MortalityLog,
  Treatment,
  Medicine,
} from '@/models/types'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const statusConfig: Record<
  PondStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  active: { label: 'Đang nuôi', variant: 'default' },
  warning: { label: 'Cảnh báo', variant: 'secondary' },
  resting: { label: 'Nghỉ', variant: 'outline' },
  cleaning: { label: 'Vệ sinh', variant: 'outline' },
  error: { label: 'Lỗi', variant: 'destructive' },
}

export default function PondDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [pond, setPond] = useState<Pond | null>(null)
  const [waterParams, setWaterParams] = useState<WaterParameter[]>([])
  const [feedingLogs, setFeedingLogs] = useState<FeedingLog[]>([])
  const [mortalityLogs, setMortalityLogs] = useState<MortalityLog[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const handleUpdateStatus = async (newStatus: PondStatus) => {
    if (!pond || newStatus === pond.status) return
    setUpdatingStatus(true)
    try {
      await ApiService.updatePondStatus(pond.id, newStatus)
      setPond({ ...pond, status: newStatus })
    } catch (error) {
      console.error('Failed to update status:', error)
    } finally {
      setUpdatingStatus(false)
    }
  }

  useEffect(() => {
    async function loadData() {
      try {
        const pondId = params.id as string
        const [
          pondData,
          manualWaterData,
          iotReadingsRes,
          feedingData,
          mortalityData,
          treatmentData,
          medicinesData,
        ] = await Promise.all([
          ApiService.getPondById(pondId),
          ApiService.getWaterParameters(pondId, 100),
          supabase
            .from('sensor_readings')
            .select('id, pond_id, ph, dissolved_oxygen, temperature, salinity, measured_at, created_at')
            .eq('pond_id', pondId)
            .neq('quality_flag', 'error')
            .order('measured_at', { ascending: false })
            .limit(60),
          ApiService.getFeedingLogs(pondId, 200),
          ApiService.getMortalityLogs(pondId),
          ApiService.getTreatments(pondId),
          ApiService.getMedicines(),
        ])

        if (pondData) {
          setPond(pondData)
          const iotMapped: WaterParameter[] = (iotReadingsRes.data ?? []).map((r: any) => ({
            id: r.id,
            pondId: r.pond_id,
            ph: Number(r.ph),
            dissolvedOxygen: Number(r.dissolved_oxygen),
            temperature: Number(r.temperature),
            salinity: Number(r.salinity),
            measuredAt: new Date(r.measured_at),
            createdAt: new Date(r.created_at || r.measured_at),
          }))

          const combinedWater = [...iotMapped, ...manualWaterData].sort(
            (a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime()
          )

          setWaterParams(combinedWater)
          setFeedingLogs(feedingData)
          setMortalityLogs(mortalityData)
          setTreatments(treatmentData)
          setMedicines(medicinesData)
        }
      } catch (error) {
        console.error('Failed to load pond data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [params.id])

  const advice = useMemo(() => {
    if (!pond) return null
    return computeSmartPondAdvice({
      pond,
      latestWater: waterParams[0] ?? null,
      mortalityLogs,
      treatments,
      medicines,
    })
  }, [pond, waterParams, mortalityLogs, treatments, medicines])

  const formatDate = (date?: Date) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('vi-VN')
  }

  const getSessionLabel = (session: string) => {
    const labels: Record<string, string> = {
      morning: 'Sáng',
      afternoon: 'Chiều',
      evening: 'Tối',
    }
    return labels[session] || session
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-32" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-1" />
          <Skeleton className="h-64 lg:col-span-2" />
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  if (!pond) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Không tìm thấy ao</p>
        <Button variant="link" onClick={() => router.push('/ponds')}>
          Quay lại danh sách ao
        </Button>
      </div>
    )
  }

  const status = statusConfig[pond.status] ?? {
    label: 'Không xác định',
    variant: 'outline' as const,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{pond.name}</h1>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-1 hover:bg-transparent"
                  disabled={updatingStatus}
                >
                  <Badge
                    variant={status.variant}
                    className={
                      pond.status === 'warning'
                        ? 'bg-warning text-warning-foreground cursor-pointer'
                        : pond.status === 'active'
                        ? 'bg-success text-success-foreground cursor-pointer'
                        : 'cursor-pointer'
                    }
                  >
                    {updatingStatus && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                    {status.label}
                    <Edit2 className="ml-1 h-3 w-3 opacity-50" />
                  </Badge>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {Object.entries(statusConfig).map(([key, config]) => (
                  <DropdownMenuItem
                    key={key}
                    onClick={() => handleUpdateStatus(key as PondStatus)}
                    disabled={pond.status === key}
                  >
                    {config.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className="text-muted-foreground">Mã ao: {pond.code}</p>
        </div>
      </div>

      {/* Trợ lý Kỹ thuật Ao nuôi Thông minh (Sinh khối, Khẩu phần ăn theo IoT & An toàn Thu hoạch) */}
      {advice && (pond.status === 'active' || pond.status === 'warning') ? (
        <Card className="border-primary/25 bg-gradient-to-r from-primary/5 via-background to-background">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">
                  Trợ lý Kỹ thuật Ao nuôi (Tự động phân tích từ Cảm biến IoT &amp; Nhật ký)
                </CardTitle>
              </div>
              <Badge
                variant="outline"
                className={
                  advice.harvestSafety.safeToHarvest
                    ? 'border-emerald-500/40 text-emerald-600 bg-emerald-500/10'
                    : 'border-amber-500/40 text-amber-600 bg-amber-500/10'
                }
              >
                {advice.harvestSafety.safeToHarvest
                  ? 'Đủ chuẩn an toàn thu hoạch'
                  : `Chờ ngưng thuốc ${advice.harvestSafety.daysRemaining} ngày`}
              </Badge>
            </div>
            <CardDescription>
              Đề xuất khẩu phần ăn theo Oxy hòa tan (DO) thực tế, ước tính sản lượng sinh khối và kiểm soát dư lượng kháng sinh
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {/* 1. Ước tính sinh khối & kích cỡ */}
            <div className="rounded-xl border bg-card p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Scale className="h-4 w-4 text-violet-500" />
                <span>Sinh khối &amp; Quy cách ước tính</span>
              </div>
              <p className="text-xl font-bold">
                {advice.estimatedBiomassKg != null
                  ? `~${advice.estimatedBiomassKg.toLocaleString('vi-VN')} kg`
                  : `Size ~${advice.estimatedSizePerKg} con/kg`}
              </p>
              <p className="text-xs text-muted-foreground">
                Size ước tính: <strong>{advice.estimatedSizePerKg} con/kg</strong> (~
                {advice.estimatedAvgWeightGram}g/con)
                {advice.survivalRatePct != null
                  ? ` · Tỷ lệ sống ~${advice.survivalRatePct}%`
                  : ''}
              </p>
            </div>

            {/* 2. Khuyến nghị khẩu phần thức ăn hôm nay theo DO/Nhiệt độ IoT */}
            <div className="rounded-xl border bg-card p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Utensils className="h-4 w-4 text-amber-500" />
                <span>Khuyến nghị cho ăn hôm nay (theo IoT)</span>
              </div>
              <p
                className={`text-xl font-bold ${
                  advice.feedAdjustmentStatus === 'stop'
                    ? 'text-destructive'
                    : advice.feedAdjustmentStatus === 'reduce'
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              >
                {advice.recommendedDailyFeedKg != null
                  ? `${advice.recommendedDailyFeedKg} kg / ngày`
                  : advice.feedAdjustmentStatus === 'stop'
                  ? 'Tạm ngưng cho ăn'
                  : '100% định mức'}
              </p>
              <p className="text-xs text-muted-foreground">{advice.feedAdjustmentReason}</p>
              {advice.sessionSplitKg && advice.recommendedDailyFeedKg! > 0 ? (
                <p className="text-[11px] font-medium text-primary pt-0.5">
                  Chia cữ: Sáng {advice.sessionSplitKg.morning}kg · Chiều{' '}
                  {advice.sessionSplitKg.afternoon}kg · Tối {advice.sessionSplitKg.evening}kg
                </p>
              ) : null}
            </div>

            {/* 3. Kiểm soát an toàn ngưng thuốc trước thu hoạch */}
            <div className="rounded-xl border bg-card p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {advice.harvestSafety.safeToHarvest ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-amber-500" />
                )}
                <span>Trạng thái xuất bán / Thu hoạch</span>
              </div>
              <p
                className={`text-sm font-bold ${
                  advice.harvestSafety.safeToHarvest ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {advice.harvestSafety.safeToHarvest
                  ? 'Sẵn sàng kéo lưới xuất bán'
                  : `Còn ${advice.harvestSafety.daysRemaining} ngày ngưng thuốc`}
              </p>
              <p className="text-xs text-muted-foreground">{advice.harvestSafety.verdict}</p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Thông tin cơ bản</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Fish className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Loại nuôi</p>
                <p className="font-medium">{pond.species?.name || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/10">
                <Ruler className="h-5 w-5 text-secondary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Diện tích</p>
                <p className="font-medium">{pond.area.toLocaleString()} m²</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                <Calendar className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Ngày thả giống</p>
                <p className="font-medium">{formatDate(pond.stockingDate)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                <Waves className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Số lượng thả</p>
                <p className="font-medium">
                  {pond.stockingQuantity?.toLocaleString() || '-'} con
                </p>
              </div>
            </div>
            {pond.stockingDate && (
              <div className="rounded-lg bg-primary/5 p-4 text-center space-y-1">
                <p className="text-3xl font-bold text-primary">
                  {pond.daysInCulture ?? '—'}
                </p>
                <p className="text-sm text-muted-foreground">Số ngày nuôi (từ ngày thả)</p>
                <p className="text-xs text-muted-foreground">
                  Bắt đầu nuôi: {formatDate(pond.cultureStartDate || pond.stockingDate)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <WaterParamsChart
            data={waterParams}
            species={pond.species}
            pondName={pond.name}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nhật ký cho ăn gần đây</CardTitle>
        </CardHeader>
        <CardContent>
          {feedingLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Chưa có dữ liệu cho ăn
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Ca</TableHead>
                  <TableHead>Loại thức ăn</TableHead>
                  <TableHead className="text-right">Khối lượng</TableHead>
                  <TableHead>Ghi chú</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {feedingLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>{formatDate(log.loggedAt)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{getSessionLabel(log.session)}</Badge>
                    </TableCell>
                    <TableCell>{log.feedType}</TableCell>
                    <TableCell className="text-right">{log.amount} kg</TableCell>
                    <TableCell className="text-muted-foreground">
                      {log.notes || '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
