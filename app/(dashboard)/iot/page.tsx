'use client'

import Link from 'next/link'
import { Activity, BatteryCharging, Droplets, RefreshCcw, ShieldCheck, ThermometerSun, Waves, Wifi } from 'lucide-react'
import { useIotDashboard } from '@/hooks/use-iot-dashboard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatPondLabel } from '@/utils/pond-label'

function formatValue(value: number | undefined, suffix: string) {
  if (value == null || Number.isNaN(value)) return '-'
  return `${value.toFixed(2)} ${suffix}`
}

export default function IotDashboardPage() {
  const { loading, error, readings, latestByPond, stats, refresh, refreshing, lastUpdatedAt } =
    useIotDashboard()

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Giám sát cảm biến IoT 24/7</h1>
          <p className="text-muted-foreground">
            Theo dõi pH, oxy hòa tan, nhiệt độ và độ mặn theo thời gian thực.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="default" asChild className="gap-2">
            <Link href="/iot-maintenance">
              <ShieldCheck className="h-4 w-4" />
              Bảo trì, Kiểm tra Rò điện & Tính m²/Thiết bị
            </Link>
          </Button>
          <Button variant="outline" onClick={refresh} className="gap-2" disabled={refreshing}>
            <RefreshCcw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Đang làm mới...' : 'Làm mới'}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>pH hiện tại</CardDescription>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Droplets className="h-5 w-5 text-blue-500" />
              {formatValue(stats.latest?.ph, '')}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Oxy hòa tan</CardDescription>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Waves className="h-5 w-5 text-cyan-500" />
              {formatValue(stats.latest?.dissolved_oxygen, 'mg/L')}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Nhiệt độ</CardDescription>
            <CardTitle className="flex items-center gap-2 text-xl">
              <ThermometerSun className="h-5 w-5 text-orange-500" />
              {formatValue(stats.latest?.temperature, '°C')}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Độ mặn</CardDescription>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Activity className="h-5 w-5 text-violet-500" />
              {formatValue(stats.latest?.salinity, 'ppt')}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dữ liệu gần nhất</CardTitle>
          <CardDescription>
            {stats.points} bản ghi, {stats.ponds} ao, {stats.warnings} bản ghi cảnh báo.
            {lastUpdatedAt && (
              <span className="ml-2">
                Cập nhật lúc {lastUpdatedAt.toLocaleTimeString('vi-VN')}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && <p className="text-sm text-muted-foreground">Đang tải dữ liệu cảm biến...</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
          {!loading && !error && readings.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Chưa có dữ liệu. Hãy gửi payload vào `POST /api/iot/ingest`.
            </p>
          )}
          {!loading &&
            !error &&
            latestByPond.length > 0 && (
            <div className="max-h-[min(70vh,520px)] space-y-3 overflow-y-auto pr-1">
            {latestByPond.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                <div className="min-w-[140px] text-xs text-muted-foreground">
                  {item.measured_at ? new Date(item.measured_at).toLocaleString('vi-VN') : 'Chưa có dữ liệu'}
                </div>
                <span className="text-sm font-medium">
                  {formatPondLabel({ pond: item.pond, pondId: item.pond_id })}
                </span>
                {item.device_id && (
                  <Badge variant="outline" className="text-xs font-mono">
                    {item.device_id}
                  </Badge>
                )}
                <span className="text-sm">pH {Number.isNaN(item.ph) ? '-' : item.ph.toFixed(2)}</span>
                <span className="text-sm">DO {Number.isNaN(item.dissolved_oxygen) ? '-' : item.dissolved_oxygen.toFixed(2)} mg/L</span>
                <span className="text-sm">T {Number.isNaN(item.temperature) ? '-' : item.temperature.toFixed(2)}°C</span>
                <span className="text-sm">Mặn {Number.isNaN(item.salinity) ? '-' : item.salinity.toFixed(2)} ppt</span>
                {item.battery != null && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <BatteryCharging className="h-3.5 w-3.5" />
                    {Number(item.battery).toFixed(0)}%
                  </span>
                )}
                {item.signal_rssi != null && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Wifi className="h-3.5 w-3.5" />
                    {item.signal_rssi} dBm
                  </span>
                )}
                <Badge
                  variant={item.quality_flag === 'good' ? 'secondary' : 'destructive'}
                  className="ml-auto"
                >
                  {item.measured_at === '' ? 'Chưa có' : item.quality_flag === 'good' ? 'Tốt' : item.quality_flag === 'suspect' ? 'Cảnh báo' : 'Lỗi'}
                </Badge>
              </div>
            ))}
            </div>
            )}
        </CardContent>
      </Card>
    </div>
  )
}
