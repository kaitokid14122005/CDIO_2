'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  BatteryCharging,
  Cpu,
  Droplets,
  Play,
  RefreshCcw,
  ShieldCheck,
  ThermometerSun,
  Waves,
  Wifi,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { toast } from 'sonner'
import { useIotDashboard } from '@/hooks/use-iot-dashboard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatPondLabel } from '@/utils/pond-label'

function formatValue(value: number | undefined, suffix: string) {
  if (value == null || Number.isNaN(value)) return '-'
  return `${value.toFixed(2)} ${suffix}`
}

export default function IotDashboardPage() {
  const {
    loading,
    error,
    readings,
    activePonds,
    latestByPond,
    stats,
    refresh,
    refreshing,
    lastUpdatedAt,
  } = useIotDashboard()

  const [selectedPondFilter, setSelectedPondFilter] = useState<string>('all')
  const [simOpen, setSimOpen] = useState(false)
  const [simPondId, setSimPondId] = useState<string>('')
  const [simPh, setSimPh] = useState('7.8')
  const [simDo, setSimDo] = useState('6.2')
  const [simTemp, setSimTemp] = useState('28.5')
  const [simSalinity, setSimSalinity] = useState('12.0')
  const [simSending, setSimSending] = useState(false)

  const chartReadings = useMemo(() => {
    const filtered =
      selectedPondFilter === 'all'
        ? readings
        : readings.filter(
            (r) => r.pond_id === selectedPondFilter || r.pond?.id === selectedPondFilter
          )

    return [...filtered]
      .slice(0, 35)
      .reverse()
      .map((r) => ({
        time: r.measured_at
          ? new Date(r.measured_at).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          : '',
        pH: Number(r.ph?.toFixed?.(2) ?? r.ph),
        DO: Number(r.dissolved_oxygen?.toFixed?.(2) ?? r.dissolved_oxygen),
        'Nhiệt độ': Number(r.temperature?.toFixed?.(1) ?? r.temperature),
        'Độ mặn': Number(r.salinity?.toFixed?.(1) ?? r.salinity),
      }))
  }, [readings, selectedPondFilter])

  const applySimPreset = (preset: 'normal' | 'low_do' | 'high_ph') => {
    if (preset === 'normal') {
      setSimPh('7.75')
      setSimDo('6.40')
      setSimTemp('28.6')
      setSimSalinity('12.5')
    } else if (preset === 'low_do') {
      setSimPh('7.60')
      setSimDo('2.35')
      setSimTemp('30.8')
      setSimSalinity('13.0')
    } else {
      setSimPh('9.25')
      setSimDo('5.10')
      setSimTemp('32.4')
      setSimSalinity('14.0')
    }
  }

  const handleSendSimulatedPacket = async () => {
    const targetPond =
      activePonds.find((p) => p.id === simPondId) ?? activePonds[0] ?? null
    if (!targetPond) {
      toast.error('Chưa có ao đang hoạt động để gửi gói tin IoT')
      return
    }

    const deviceId =
      targetPond.iot_device_id ||
      `ESP32-${String(targetPond.code || 'A01').replace(/^A/i, 'AO')}`

    setSimSending(true)
    try {
      const res = await fetch('/api/iot/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId,
          pondId: targetPond.id,
          ph: Number(simPh),
          dissolvedOxygen: Number(simDo),
          temperature: Number(simTemp),
          salinity: Number(simSalinity),
          battery: 94,
          signalRssi: -61,
        }),
      })

      const payload = await res.json()
      if (!res.ok) {
        toast.error(payload.error || 'Gửi gói tin cảm biến thất bại')
        return
      }

      toast.success(
        `Đã phát gói tin từ ${deviceId} vào ${targetPond.name} (Trạng thái: ${payload.qualityFlag})`
      )
      await refresh()
    } catch {
      toast.error('Lỗi kết nối tới /api/iot/ingest')
    } finally {
      setSimSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Giám sát cảm biến IoT 24/7</h1>
          <p className="text-muted-foreground">
            Theo dõi pH, oxy hòa tan, nhiệt độ và độ mặn theo thời gian thực.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={simOpen ? 'secondary' : 'outline'}
            onClick={() => {
              if (!simPondId && activePonds[0]) setSimPondId(activePonds[0].id)
              setSimOpen((v) => !v)
            }}
            className="gap-2"
          >
            <Cpu className="h-4 w-4 text-primary" />
            {simOpen ? 'Ẩn Trạm mô phỏng ESP32' : 'Mô phỏng Gửi gói tin ESP32'}
          </Button>
          <Button variant="default" asChild className="gap-2">
            <Link href="/iot-maintenance">
              <ShieldCheck className="h-4 w-4" />
              Bảo trì &amp; An toàn Rò điện
            </Link>
          </Button>
          <Button variant="outline" onClick={refresh} className="gap-2" disabled={refreshing}>
            <RefreshCcw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Đang làm mới...' : 'Làm mới'}
          </Button>
        </div>
      </div>

      {/* Trạm mô phỏng phát gói tin ESP32 trực tiếp trên Web */}
      {simOpen ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-primary" />
                  Trạm Mô phỏng Phát Gói tin Cảm biến ESP32 (Live Ingest Simulator)
                </CardTitle>
                <CardDescription>
                  Bắn trực tiếp payload JSON vào <code>POST /api/iot/ingest</code> để kiểm thử biểu
                  đồ thời gian thực và hệ thống sinh cảnh báo tự động
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => applySimPreset('normal')}
                >
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  Kịch bản Nước chuẩn
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => applySimPreset('low_do')}
                >
                  <AlertTriangle className="mr-1.5 h-3.5 w-3.5 text-destructive" />
                  Kịch bản Tụt Oxy (2.35 mg/L)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => applySimPreset('high_ph')}
                >
                  <AlertTriangle className="mr-1.5 h-3.5 w-3.5 text-amber-600" />
                  Kịch bản pH cao (9.25)
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-6 items-end">
            <div className="sm:col-span-2 grid gap-1.5">
              <Label className="text-xs">Ao nhận tín hiệu cảm biến</Label>
              <Select
                value={simPondId || activePonds[0]?.id || ''}
                onValueChange={setSimPondId}
              >
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Chọn ao" />
                </SelectTrigger>
                <SelectContent>
                  {activePonds.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">pH</Label>
              <Input
                type="number"
                step="0.05"
                className="bg-background"
                value={simPh}
                onChange={(e) => setSimPh(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">DO (mg/L)</Label>
              <Input
                type="number"
                step="0.1"
                className="bg-background"
                value={simDo}
                onChange={(e) => setSimDo(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">Nhiệt độ (°C)</Label>
              <Input
                type="number"
                step="0.1"
                className="bg-background"
                value={simTemp}
                onChange={(e) => setSimTemp(e.target.value)}
              />
            </div>
            <Button onClick={handleSendSimulatedPacket} disabled={simSending}>
              <Play className="mr-1.5 h-4 w-4" />
              {simSending ? 'Đang gửi...' : 'Phát gói tin'}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>pH mới nhất</CardDescription>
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

      {/* Biểu đồ xu hướng thông số IoT theo thời gian thực */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Biểu đồ biến thiên cảm biến thời gian thực</CardTitle>
              <CardDescription>
                Xu hướng 35 gói tin IoT gần nhất để phát hiện sớm sụt giảm Oxy hoặc biến động pH
              </CardDescription>
            </div>
            <Select value={selectedPondFilter} onValueChange={setSelectedPondFilter}>
              <SelectTrigger className="w-52">
                <SelectValue placeholder="Tất cả các ao" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả các ao</SelectItem>
                {activePonds.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {chartReadings.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-sm text-muted-foreground">
              Chưa có mẫu đo cho bộ lọc này. Bạn có thể bấm &ldquo;Mô phỏng Gửi gói tin ESP32&rdquo; ở trên để phát dữ liệu thử.
            </div>
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartReadings}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="time"
                    className="text-xs"
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  />
                  <YAxis
                    yAxisId="left"
                    domain={[0, 15]}
                    className="text-xs"
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[15, 40]}
                    className="text-xs"
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="pH"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="DO"
                    stroke="#06b6d4"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="Nhiệt độ"
                    stroke="#f97316"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trạng thái mới nhất tại từng trạm ao</CardTitle>
          <CardDescription>
            {stats.points} trạm, {stats.ponds} ao, {stats.warnings} trạm có cảnh báo.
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
              Chưa có dữ liệu. Hãy bật Trạm mô phỏng ESP32 phía trên hoặc gửi payload vào `POST /api/iot/ingest`.
            </p>
          )}
          {!loading && !error && latestByPond.length > 0 && (
            <div className="max-h-[min(70vh,520px)] space-y-3 overflow-y-auto pr-1">
              {latestByPond.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
                >
                  <div className="min-w-[140px] text-xs text-muted-foreground">
                    {item.measured_at
                      ? new Date(item.measured_at).toLocaleString('vi-VN')
                      : 'Chưa có dữ liệu'}
                  </div>
                  <Link
                    href={`/ponds/${item.pond?.id || item.pond_id}`}
                    className="text-sm font-medium hover:text-primary hover:underline"
                  >
                    {formatPondLabel({ pond: item.pond, pondId: item.pond_id })}
                  </Link>
                  {item.device_id && (
                    <Badge variant="outline" className="text-xs font-mono">
                      {item.device_id}
                    </Badge>
                  )}
                  <span className="text-sm">
                    pH {Number.isNaN(item.ph) ? '-' : item.ph.toFixed(2)}
                  </span>
                  <span className="text-sm">
                    DO {Number.isNaN(item.dissolved_oxygen) ? '-' : item.dissolved_oxygen.toFixed(2)}{' '}
                    mg/L
                  </span>
                  <span className="text-sm">
                    T {Number.isNaN(item.temperature) ? '-' : item.temperature.toFixed(2)}°C
                  </span>
                  <span className="text-sm">
                    Mặn {Number.isNaN(item.salinity) ? '-' : item.salinity.toFixed(2)} ppt
                  </span>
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
                    {item.measured_at === ''
                      ? 'Chưa có'
                      : item.quality_flag === 'good'
                      ? 'Tốt'
                      : item.quality_flag === 'suspect'
                      ? 'Cảnh báo'
                      : 'Lỗi'}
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
