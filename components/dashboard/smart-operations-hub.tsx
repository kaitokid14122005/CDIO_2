'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Sparkles,
  Store,
  Utensils,
  Cpu,
  QrCode,
  ArrowRight,
  Scale,
  ShieldCheck,
  ShieldAlert,
  Waves,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ApiService } from '@/services/api'
import { supabase } from '@/lib/supabase'
import { computeSmartPondAdvice, type SmartPondAdvice } from '@/utils/smart-pond-advisor'
import type { Pond } from '@/models/types'

type PondAdviceRow = {
  pond: Pond
  advice: SmartPondAdvice
  latestDo: number | null
}

export function SmartOperationsHub() {
  const [pondRows, setPondRows] = useState<PondAdviceRow[]>([])
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0)
  const [deliveringOrdersCount, setDeliveringOrdersCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function loadHub() {
      try {
        const [allPonds, medicines, sessionRes] = await Promise.all([
          ApiService.getPonds(),
          ApiService.getMedicines(),
          supabase.auth.getSession(),
        ])

        const active = allPonds.filter(
          (p) => p.status === 'active' || p.status === 'warning'
        )
        const pondIds = active.map((p) => p.id)

        const [readingsRes, treatmentsRes, mortalityRes, ordersRes] = await Promise.all([
          pondIds.length > 0
            ? supabase
                .from('sensor_readings')
                .select('pond_id, ph, dissolved_oxygen, temperature, salinity, measured_at')
                .in('pond_id', pondIds)
                .neq('quality_flag', 'error')
                .order('measured_at', { ascending: false })
                .limit(120)
            : Promise.resolve({ data: [] as any[] }),
          pondIds.length > 0
            ? supabase
                .from('treatments')
                .select('*')
                .in('pond_id', pondIds)
            : Promise.resolve({ data: [] as any[] }),
          pondIds.length > 0
            ? supabase
                .from('mortality_logs')
                .select('*')
                .in('pond_id', pondIds)
            : Promise.resolve({ data: [] as any[] }),
          supabase
            .from('restaurant_orders')
            .select('id, status, farm_user_id')
            .in('status', ['pending', 'confirmed', 'delivering']),
        ])

        const latestWaterByPond = new Map<string, any>()
        for (const r of readingsRes.data ?? []) {
          if (r.pond_id && !latestWaterByPond.has(r.pond_id)) {
            latestWaterByPond.set(r.pond_id, {
              id: r.pond_id,
              pondId: r.pond_id,
              ph: Number(r.ph),
              dissolvedOxygen: Number(r.dissolved_oxygen),
              temperature: Number(r.temperature),
              salinity: Number(r.salinity),
              measuredAt: new Date(r.measured_at),
              createdAt: new Date(r.measured_at),
            })
          }
        }

        const rows: PondAdviceRow[] = active.map((pond) => {
          const pondTreatments = (treatmentsRes.data ?? [])
            .filter((t: any) => t.pond_id === pond.id)
            .map((t: any) => ({
              id: t.id,
              pondId: t.pond_id,
              diseaseName: t.disease_name,
              medicineName: t.medicine_name,
              dosage: t.dosage,
              startDate: new Date(t.start_date),
              endDate: t.end_date ? new Date(t.end_date) : undefined,
              notes: t.notes,
              createdAt: new Date(t.created_at),
            }))

          const pondMortalities = (mortalityRes.data ?? [])
            .filter((m: any) => m.pond_id === pond.id)
            .map((m: any) => ({
              id: m.id,
              pondId: m.pond_id,
              quantity: Number(m.quantity || 0),
              cause: m.cause,
              loggedAt: new Date(m.logged_at),
              createdAt: new Date(m.created_at),
            }))

          const latestW = latestWaterByPond.get(pond.id) ?? null
          const advice = computeSmartPondAdvice({
            pond,
            latestWater: latestW,
            mortalityLogs: pondMortalities,
            treatments: pondTreatments,
            medicines,
          })

          return {
            pond,
            advice,
            latestDo: latestW ? latestW.dissolvedOxygen : null,
          }
        })

        const uid = sessionRes.data.session?.user?.id
        const myOrders = (ordersRes.data ?? []).filter(
          (o: any) => !uid || !o.farm_user_id || o.farm_user_id === uid
        )

        if (mounted) {
          setPondRows(rows)
          setPendingOrdersCount(
            myOrders.filter((o: any) => o.status === 'pending' || o.status === 'confirmed').length
          )
          setDeliveringOrdersCount(
            myOrders.filter((o: any) => o.status === 'delivering').length
          )
        }
      } catch (err) {
        console.error('SmartOperationsHub load error:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadHub()
    return () => {
      mounted = false
    }
  }, [])

  if (loading) return null

  const totalBiomassKg = pondRows.reduce(
    (sum, r) => sum + (r.advice.estimatedBiomassKg ?? 0),
    0
  )
  const totalDailyFeedKg = Number(
    pondRows
      .reduce((sum, r) => sum + (r.advice.recommendedDailyFeedKg ?? 0), 0)
      .toFixed(1)
  )
  const harvestReadyCount = pondRows.filter(
    (r) => r.advice.harvestSafety.safeToHarvest
  ).length

  return (
    <Card className="border-primary/25 bg-gradient-to-br from-primary/5 via-background to-background">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              Trung tâm Điều hành Thông minh &amp; Kết nối Nhà hàng
            </CardTitle>
            <CardDescription>
              Dự báo sinh khối, định mức thức ăn tự động theo Oxy IoT, kiểm soát ngưng kháng sinh và điều phối đơn Nhà hàng
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/iot">
                <Cpu className="mr-1.5 h-3.5 w-3.5 text-primary" />
                Trạm mô phỏng ESP32
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/traceability">
                <QrCode className="mr-1.5 h-3.5 w-3.5" />
                Truy xuất QR
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/restaurant-orders">
                <Store className="mr-1.5 h-3.5 w-3.5" />
                Đơn Nhà hàng ({pendingOrdersCount + deliveringOrdersCount})
              </Link>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-card p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Scale className="h-3.5 w-3.5 text-violet-500" />
              <span>Sinh khối ước tính toàn trại</span>
            </div>
            <p className="text-xl font-bold">
              ~{totalBiomassKg.toLocaleString('vi-VN')} kg
            </p>
            <p className="text-[11px] text-muted-foreground">
              Tính trên {pondRows.length} ao đang nuôi theo ngày tuổi &amp; hao hụt
            </p>
          </div>

          <div className="rounded-xl border bg-card p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Utensils className="h-3.5 w-3.5 text-amber-500" />
              <span>Khẩu phần ăn khuyến nghị hôm nay</span>
            </div>
            <p className="text-xl font-bold text-primary">{totalDailyFeedKg} kg / ngày</p>
            <p className="text-[11px] text-muted-foreground">
              Đã tự động hiệu chỉnh theo Oxy (DO) &amp; nhiệt độ IoT
            </p>
          </div>

          <div className="rounded-xl border bg-card p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Ao đủ chuẩn an toàn thu hoạch</span>
            </div>
            <p className="text-xl font-bold text-emerald-600">
              {harvestReadyCount} / {pondRows.length} ao
            </p>
            <p className="text-[11px] text-muted-foreground">
              Đảm bảo thời gian ngưng thuốc kháng sinh
            </p>
          </div>

          <Link
            href="/restaurant-orders"
            className="rounded-xl border bg-card p-3.5 space-y-1 hover:border-primary/50 transition-colors block"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5 text-teal-600" />
                <span>Kết nối Nhà hàng B2B</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
            <p className="text-xl font-bold">
              {pendingOrdersCount} chờ xuất · {deliveringOrdersCount} đang giao
            </p>
            <p className="text-[11px] text-muted-foreground">
              Bấm để điều phối xe sục oxy sống lên nhà hàng
            </p>
          </Link>
        </div>

        {pondRows.length > 0 ? (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {pondRows.slice(0, 6).map(({ pond, advice, latestDo }) => (
              <Link
                key={pond.id}
                href={`/ponds/${pond.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border bg-card/80 px-3.5 py-2.5 hover:border-primary/40 hover:bg-card transition-all"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-sm truncate">{pond.name}</span>
                    <span className="text-xs text-muted-foreground">
                      ({pond.species?.name || pond.code})
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    Ăn:{' '}
                    <strong
                      className={
                        advice.feedAdjustmentStatus === 'stop'
                          ? 'text-destructive'
                          : advice.feedAdjustmentStatus === 'reduce'
                          ? 'text-amber-600'
                          : 'text-foreground'
                      }
                    >
                      {advice.recommendedDailyFeedKg ?? 0} kg/ngày
                    </strong>
                    {latestDo != null ? (
                      <span className="ml-2 inline-flex items-center gap-0.5">
                        <Waves className="h-3 w-3 text-cyan-500 inline" /> DO {latestDo.toFixed(1)}
                      </span>
                    ) : null}
                  </p>
                </div>

                {advice.harvestSafety.safeToHarvest ? (
                  <Badge
                    variant="outline"
                    className="shrink-0 text-[10px] border-emerald-500/30 text-emerald-600"
                  >
                    An toàn xuất
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="shrink-0 text-[10px] border-amber-500/30 text-amber-600"
                  >
                    <ShieldAlert className="mr-1 h-3 w-3" />
                    Chờ {advice.harvestSafety.daysRemaining}d
                  </Badge>
                )}
              </Link>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
