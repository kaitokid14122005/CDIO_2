'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ShieldAlert,
  ShieldCheck,
  Zap,
  Ruler,
  Wrench,
  Cpu,
  BatteryCharging,
  Wifi,
  AlertTriangle,
  Plus,
  RefreshCcw,
  CheckCircle2,
  FlaskConical,
  Copy,
  Check,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import {
  calculatePondCoverage,
  evaluateElectricalSafety,
  evaluateFieldGridSurvey,
  type AerationLevel,
  type PondShape,
} from '@/utils/iot-quality-safety'
import type { FishBehaviorStatus, MaintenanceAction } from '@/models/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

const LOCAL_FALLBACK_KEY = 'aquatrace_iot_maintenance_fallback_v1'

type FallbackStore = {
  devices: any[]
  calibrations: any[]
  maintenanceLogs: any[]
}

function readLocalFallback(): FallbackStore {
  if (typeof window === 'undefined') {
    return { devices: [], calibrations: [], maintenanceLogs: [] }
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_FALLBACK_KEY)
    if (!raw) return { devices: [], calibrations: [], maintenanceLogs: [] }
    const parsed = JSON.parse(raw)
    return {
      devices: parsed.devices ?? [],
      calibrations: parsed.calibrations ?? [],
      maintenanceLogs: parsed.maintenanceLogs ?? [],
    }
  } catch {
    return { devices: [], calibrations: [], maintenanceLogs: [] }
  }
}

function writeLocalFallback(store: FallbackStore) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(store))
}

export default function IotMaintenanceAndSafetyPage() {
  const [loading, setLoading] = useState(true)
  const [migrationRequired, setMigrationRequired] = useState(false)
  const [migrationSql, setMigrationSql] = useState('')
  const [copiedSqlHint, setCopiedSqlHint] = useState(false)
  const [ponds, setPonds] = useState<any[]>([])
  const [devices, setDevices] = useState<any[]>([])
  const [calibrations, setCalibrations] = useState<any[]>([])
  const [maintenanceLogs, setMaintenanceLogs] = useState<any[]>([])
  const [latestTelemetry, setLatestTelemetry] = useState<Record<string, any>>({})
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  // --- Form 1: Kiểm tra Rò điện & An toàn Cá ---
  const [safetyDeviceCode, setSafetyDeviceCode] = useState('ESP32-AO01')
  const [safetyPondId, setSafetyPondId] = useState('')
  const [safetyAction, setSafetyAction] = useState<MaintenanceAction>('safety_check')
  const [acMv, setAcMv] = useState('45')
  const [dcMv, setDcMv] = useState('18')
  const [insulationMohm, setInsulationMohm] = useState('50')
  const [rcd30maOk, setRcd30maOk] = useState(true)
  const [crossProbeOk, setCrossProbeOk] = useState(true)
  const [fishBehavior, setFishBehavior] = useState<FishBehaviorStatus>('normal')
  const [safetyTech, setSafetyTech] = useState('')
  const [safetyNotes, setSafetyNotes] = useState('')

  // --- Form 2: Tính m²/thiết bị & Khảo sát lưới DO ---
  const [selectedCoveragePondId, setSelectedCoveragePondId] = useState('')
  const [areaM2, setAreaM2] = useState('2500')
  const [depthCm, setDepthCm] = useState('140')
  const [aeration, setAeration] = useState<AerationLevel>('medium')
  const [pondShape, setPondShape] = useState<PondShape>('compact')
  const [intensive, setIntensive] = useState(true)
  const [gridDoInput, setGridDoInput] = useState('5.4, 5.1, 4.3, 5.2')
  const [gridTempInput, setGridTempInput] = useState('28.2, 28.4, 28.0, 28.3')

  // --- Form 3: Đăng ký Đa thiết bị / Ao ---
  const [newDevCode, setNewDevCode] = useState('')
  const [newDevName, setNewDevName] = useState('')
  const [newDevPondId, setNewDevPondId] = useState('')
  const [newDevPos, setNewDevPos] = useState('Góc cuối gió / xa quạt nước nhất')
  const [newDevDepth, setNewDevDepth] = useState('90')
  const [newDevPower, setNewDevPower] = useState('solar_12v')
  const [newDevIsolated, setNewDevIsolated] = useState(true)
  const [newDevApiKey, setNewDevApiKey] = useState('')

  // --- Form 4: Hiệu chuẩn đầu đo ---
  const [calDeviceCode, setCalDeviceCode] = useState('ESP32-AO01')
  const [calSensorType, setCalSensorType] = useState<'ph' | 'do' | 'temperature' | 'salinity'>('ph')
  const [calRefVal, setCalRefVal] = useState('7.00')
  const [calMeasVal, setCalMeasVal] = useState('7.18')
  const [calValidDays, setCalValidDays] = useState('14')
  const [calTech, setCalTech] = useState('')

  const getAuthHeaders = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`
    }
    return headers
  }

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const headers = await getAuthHeaders()
      const res = await fetch('/api/iot/maintenance', { cache: 'no-store', headers })
      const data = await res.json()
      const local = readLocalFallback()

      if (res.ok) {
        setMigrationRequired(Boolean(data.migrationRequired))
        setMigrationSql(data.migrationSql || '')
        const pondList = data.ponds ?? []
        setPonds(pondList)
        setLatestTelemetry(data.latestTelemetryByDevice ?? {})

        if (data.migrationRequired) {
          setDevices(local.devices)
          setCalibrations(local.calibrations)
          setMaintenanceLogs(local.maintenanceLogs)
        } else {
          setDevices(data.devices ?? [])
          setCalibrations(data.calibrations ?? [])
          setMaintenanceLogs(data.maintenanceLogs ?? [])
        }

        if (pondList.length > 0) {
          setSafetyPondId((prev) => prev || pondList[0].id)
          setNewDevPondId((prev) => prev || pondList[0].id)
          setSelectedCoveragePondId((prev) => {
            if (prev) return prev
            if (pondList[0].area) setAreaM2(String(pondList[0].area))
            return pondList[0].id
          })
        }
      }
    } catch {
      // fallback local
      const local = readLocalFallback()
      setDevices(local.devices)
      setCalibrations(local.calibrations)
      setMaintenanceLogs(local.maintenanceLogs)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Hợp nhất thiết bị đã đăng ký + thiết bị tự phát hiện qua sensor_readings / ponds.iot_device_id
  const unifiedDevices = useMemo(() => {
    const map = new Map<string, any>()
    const pondMap = new Map(ponds.map((p) => [p.id, p]))

    for (const d of devices) {
      const code = d.device_code
      const tele = latestTelemetry[code]
      const pond = pondMap.get(d.pond_id)
      map.set(code, {
        ...d,
        pondLabel: pond ? `${pond.code} - ${pond.name}` : d.pond_id,
        telemetry: tele ?? null,
      })
    }

    for (const p of ponds) {
      if (p.iot_device_id && !map.has(p.iot_device_id)) {
        const tele = latestTelemetry[p.iot_device_id]
        map.set(p.iot_device_id, {
          device_code: p.iot_device_id,
          name: `Trạm mặc định (${p.code})`,
          pond_id: p.id,
          pondLabel: `${p.code} - ${p.name}`,
          position_label: 'Chưa khai báo vị trí trong ao',
          depth_cm: 80,
          power_source: 'solar_12v',
          galvanic_isolation: true,
          status: 'active',
          telemetry: tele ?? null,
          autoDiscovered: true,
        })
      }
    }

    for (const [code, tele] of Object.entries(latestTelemetry)) {
      if (!map.has(code)) {
        const pond = pondMap.get(tele.pond_id)
        map.set(code, {
          device_code: code,
          name: `Thiết bị gửi tin (${code})`,
          pond_id: tele.pond_id,
          pondLabel: pond ? `${pond.code} - ${pond.name}` : tele.pond_id,
          position_label: 'Tự động phát hiện từ luồng Ingest',
          depth_cm: 80,
          power_source: 'solar_12v',
          galvanic_isolation: true,
          status: 'active',
          telemetry: tele,
          autoDiscovered: true,
        })
      }
    }

    return Array.from(map.values())
  }, [devices, ponds, latestTelemetry])

  // Live đánh giá an toàn điện
  const liveSafety = useMemo(
    () =>
      evaluateElectricalSafety({
        strayVoltageAcMv: acMv === '' ? null : Number(acMv),
        strayVoltageDcMv: dcMv === '' ? null : Number(dcMv),
        insulationMohm: insulationMohm === '' ? null : Number(insulationMohm),
        rcd30maOk,
        crossProbeOk,
        fishBehavior,
      }),
    [acMv, dcMv, insulationMohm, rcd30maOk, crossProbeOk, fishBehavior]
  )

  // Live tính toán diện tích m²/thiết bị
  const liveCoverage = useMemo(
    () =>
      calculatePondCoverage({
        areaM2: Number(areaM2) || 1000,
        depthCm: Number(depthCm) || 130,
        aeration,
        shape: pondShape,
        intensiveStocking: intensive,
      }),
    [areaM2, depthCm, aeration, pondShape, intensive]
  )

  // Live khảo sát lưới thực địa
  const liveGridSurvey = useMemo(() => {
    const parseNums = (s: string) =>
      s
        .split(/[,;\s]+/)
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isFinite(n) && n > 0)
    return evaluateFieldGridSurvey(parseNums(gridDoInput), parseNums(gridTempInput))
  }, [gridDoInput, gridTempInput])

  const handleSaveSafetyLog = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setFeedback(null)
    const payload = {
      deviceCode: safetyDeviceCode,
      pondId: safetyPondId || null,
      action: safetyAction,
      strayVoltageAcMv: acMv,
      strayVoltageDcMv: dcMv,
      insulationMohm,
      rcd30maOk,
      crossProbeOk,
      fishBehavior,
      technician: safetyTech,
      notes: safetyNotes,
    }

    try {
      const headers = await getAuthHeaders()
      const res = await fetch('/api/iot/maintenance', {
        method: 'POST',
        headers,
        body: JSON.stringify({ entity: 'maintenance_log', payload }),
      })
      if (res.ok) {
        setFeedback('Đã lưu biên bản kiểm tra an toàn điện & bảo trì lên Supabase!')
        await fetchData()
      } else {
        const local = readLocalFallback()
        local.maintenanceLogs.unshift({
          id: crypto.randomUUID(),
          device_code: safetyDeviceCode,
          pond_id: safetyPondId,
          performed_at: new Date().toISOString(),
          action: safetyAction,
          stray_voltage_ac_mv: acMv ? Number(acMv) : null,
          stray_voltage_dc_mv: dcMv ? Number(dcMv) : null,
          insulation_mohm: insulationMohm ? Number(insulationMohm) : null,
          rcd_30ma_ok: rcd30maOk,
          cross_probe_ok: crossProbeOk,
          fish_behavior: fishBehavior,
          safety_verdict: liveSafety.verdict,
          technician: safetyTech,
          notes: safetyNotes,
        })
        writeLocalFallback(local)
        setMaintenanceLogs([...local.maintenanceLogs])
        setFeedback(
          'Đã lưu biên bản vào bộ nhớ cục bộ (chạy file SQL migration trong Supabase để đồng bộ lên đám mây).'
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegisterDevice = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDevCode.trim() || !newDevPondId) return
    setSubmitting(true)
    setFeedback(null)

    const payload = {
      pondId: newDevPondId,
      deviceCode: newDevCode.trim(),
      name: newDevName.trim() || newDevCode.trim(),
      positionLabel: newDevPos,
      depthCm: Number(newDevDepth) || 80,
      powerSource: newDevPower,
      galvanicIsolation: newDevIsolated,
      deviceApiKey: newDevApiKey.trim() || null,
      status: 'active',
    }

    try {
      const headers = await getAuthHeaders()
      const res = await fetch('/api/iot/maintenance', {
        method: 'POST',
        headers,
        body: JSON.stringify({ entity: 'device', payload }),
      })
      if (res.ok) {
        setFeedback(`Đã gắn thiết bị ${payload.deviceCode} vào ao thành công!`)
        setNewDevCode('')
        setNewDevName('')
        setNewDevApiKey('')
        await fetchData()
      } else {
        const local = readLocalFallback()
        local.devices = [
          {
            id: crypto.randomUUID(),
            pond_id: payload.pondId,
            device_code: payload.deviceCode,
            name: payload.name,
            position_label: payload.positionLabel,
            depth_cm: payload.depthCm,
            power_source: payload.powerSource,
            galvanic_isolation: payload.galvanicIsolation,
            status: 'active',
          },
          ...local.devices.filter((d) => d.device_code !== payload.deviceCode),
        ]
        writeLocalFallback(local)
        setDevices([...local.devices])
        setFeedback(`Đã lưu thiết bị ${payload.deviceCode} tạm thời trên trình duyệt.`)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleMaintenanceMode = async (deviceCode: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'maintenance' ? 'active' : 'maintenance'
    const headers = await getAuthHeaders()
    const res = await fetch('/api/iot/maintenance', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        entity: 'device_status',
        payload: { deviceCode, status: nextStatus },
      }),
    })
    if (res.ok) {
      await fetchData()
    } else {
      const local = readLocalFallback()
      local.devices = local.devices.map((d) =>
        d.device_code === deviceCode ? { ...d, status: nextStatus } : d
      )
      writeLocalFallback(local)
      setDevices([...local.devices])
    }
  }

  const handleSaveCalibration = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setFeedback(null)

    const payload = {
      deviceCode: calDeviceCode,
      sensorType: calSensorType,
      referenceValue: Number(calRefVal),
      measuredValue: Number(calMeasVal),
      validDays: Number(calValidDays) || 14,
      technician: calTech,
    }

    try {
      const headers = await getAuthHeaders()
      const res = await fetch('/api/iot/maintenance', {
        method: 'POST',
        headers,
        body: JSON.stringify({ entity: 'calibration', payload }),
      })
      if (res.ok) {
        setFeedback('Đã ghi nhận lịch hiệu chuẩn đầu đo!')
        await fetchData()
      } else {
        const local = readLocalFallback()
        const nextDue = new Date(
          Date.now() + payload.validDays * 24 * 60 * 60 * 1000
        ).toISOString()
        local.calibrations.unshift({
          id: crypto.randomUUID(),
          device_code: payload.deviceCode,
          sensor_type: payload.sensorType,
          calibrated_at: new Date().toISOString(),
          next_due_at: nextDue,
          reference_value: payload.referenceValue,
          measured_value: payload.measuredValue,
          drift_offset: payload.measuredValue - payload.referenceValue,
          technician: payload.technician,
        })
        writeLocalFallback(local)
        setCalibrations([...local.calibrations])
        setFeedback('Đã lưu lịch hiệu chuẩn cục bộ.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const overdueCalCount = useMemo(
    () =>
      calibrations.filter(
        (c) => c.next_due_at && new Date(c.next_due_at).getTime() < Date.now()
      ).length,
    [calibrations]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Bảo trì Thiết bị, Kiểm tra Rò điện & Quy hoạch Trạm đo IoT
          </h1>
          <p className="text-muted-foreground">
            Kiểm soát an toàn dòng điện đối với cá/tôm, tính diện tích đại diện (m²/thiết bị), quản lý đa trạm đo và lịch hiệu chuẩn đầu đo.
          </p>
        </div>
        <Button variant="outline" onClick={fetchData} disabled={loading} className="gap-2">
          <RefreshCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </Button>
      </div>

      {migrationRequired && (
        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
            <div className="space-y-1">
              <p className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Chế độ lưu tạm trên trình duyệt (Chưa chạy SQL Migration trên Supabase)
              </p>
              <p className="text-sm text-muted-foreground">
                Mọi công cụ tính toán và nhật ký vẫn hoạt động ngay. Để lưu vĩnh viễn lên Supabase cho đa thiết bị/ao, hãy chạy file{' '}
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                  scripts/sql/iot_device_maintenance_and_safety.sql
                </code>{' '}
                trong Supabase SQL Editor.
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              className="gap-2"
              onClick={() => {
                navigator.clipboard.writeText(
                  migrationSql || 'scripts/sql/iot_device_maintenance_and_safety.sql'
                )
                setCopiedSqlHint(true)
                setTimeout(() => setCopiedSqlHint(false), 3000)
                window.open(
                  'https://supabase.com/dashboard/project/yyxwvzqfzjikglgcuepn/sql/new',
                  '_blank',
                  'noopener,noreferrer'
                )
              }}
            >
              {copiedSqlHint ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedSqlHint
                ? 'Đã chép toàn bộ mã SQL! Hãy Ctrl+V & bấm Run'
                : 'Chép mã SQL & Mở Supabase SQL Editor'}
            </Button>
          </CardContent>
        </Card>
      )}

      {feedback && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {/* KPI Tổng quan */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng trạm cảm biến</CardDescription>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Cpu className="h-5 w-5 text-blue-500" />
              {unifiedDevices.length} trạm / {ponds.length} ao
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Trạng thái An toàn Điện</CardDescription>
            <CardTitle className="flex items-center gap-2 text-xl">
              {liveSafety.verdict === 'safe' ? (
                <ShieldCheck className="h-5 w-5 text-emerald-500" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-destructive" />
              )}
              {liveSafety.verdict === 'safe'
                ? 'Đạt chuẩn SELV'
                : liveSafety.verdict === 'warning'
                ? 'Cần kiểm tra mass'
                : 'Cảnh báo rò điện!'}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Định mức Diện tích Đo</CardDescription>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Ruler className="h-5 w-5 text-cyan-500" />
              ≤ {liveCoverage.maxRepresentativeM2PerProbe.toLocaleString('vi-VN')} m²/trạm
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Đầu đo quá hạn hiệu chuẩn</CardDescription>
            <CardTitle className="flex items-center gap-2 text-xl">
              <FlaskConical className="h-5 w-5 text-amber-500" />
              {overdueCalCount} đầu đo
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="safety" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="safety" className="gap-1.5">
            <Zap className="h-4 w-4" />
            1. Kiểm tra Rò điện & An toàn Cá
          </TabsTrigger>
          <TabsTrigger value="coverage" className="gap-1.5">
            <Ruler className="h-4 w-4" />
            2. Diện tích Đo (m²/Thiết bị)
          </TabsTrigger>
          <TabsTrigger value="devices" className="gap-1.5">
            <Cpu className="h-4 w-4" />
            3. Đa Thiết bị / Ao & Pin, Sóng
          </TabsTrigger>
          <TabsTrigger value="calibration" className="gap-1.5">
            <Wrench className="h-4 w-4" />
            4. Hiệu chuẩn & Vệ sinh Đầu đo
          </TabsTrigger>
        </TabsList>

        {/* ================= TAB 1: RÒ ĐIỆN & AN TOÀN CÁ ================= */}
        <TabsContent value="safety" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Biên bản Đo Kiểm Rò Điện Dưới Nước & Thử Sinh Học</CardTitle>
                <CardDescription>
                  Đo bằng đồng hồ vạn năng (1 que nhúng nước cạnh đầu đo, 1 que cắm cọc tiếp địa trên bờ) khi BẬT thiết bị & quạt nước.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveSafetyLog} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Mã thiết bị kiểm tra</Label>
                      <Input
                        value={safetyDeviceCode}
                        onChange={(e) => setSafetyDeviceCode(e.target.value)}
                        placeholder="VD: ESP32-AO01"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Loại công việc</Label>
                      <select
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                        value={safetyAction}
                        onChange={(e) => setSafetyAction(e.target.value as MaintenanceAction)}
                      >
                        <option value="safety_check">Kiểm tra rò điện & an toàn cá</option>
                        <option value="clean_biofouling">Vệ sinh rong rêu / bùn bám đầu đo</option>
                        <option value="replace_probe">Thay thế đầu đo lão hóa</option>
                        <option value="battery_check">Kiểm tra pin & tấm năng lượng mặt trời</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label className="whitespace-nowrap">Rò điện AC (mV)</Label>
                      <Input
                        type="number"
                        step="1"
                        value={acMv}
                        onChange={(e) => setAcMv(e.target.value)}
                        placeholder="< 500 mV"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Đạt &lt; 500 · Nguy hiểm ≥ 2.000
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="whitespace-nowrap">Rò điện DC (mV)</Label>
                      <Input
                        type="number"
                        step="1"
                        value={dcMv}
                        onChange={(e) => setDcMv(e.target.value)}
                        placeholder="< 150 mV"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Đạt &lt; 150 · Nguy hiểm ≥ 1.000
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="whitespace-nowrap">Cách điện (MΩ)</Label>
                      <Input
                        type="number"
                        step="0.5"
                        value={insulationMohm}
                        onChange={(e) => setInsulationMohm(e.target.value)}
                        placeholder=">= 10 MΩ"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Đạt ≥ 10 · Thấm nước &lt; 2
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-sm font-normal">
                        Tủ điện quạt nước/máy bơm 220V đã qua CB chống giật (RCD/ELCB ≤ 30mA) & phao chỉ dùng 12V DC
                      </Label>
                      <Switch checked={rcd30maOk} onCheckedChange={setRcd30maOk} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-sm font-normal">
                        Bật đồng thời đầu đo EC/độ mặn và quạt nước mà số pH không bị nhảy loạn (đã cách ly Galvanic)
                      </Label>
                      <Switch checked={crossProbeOk} onCheckedChange={setCrossProbeOk} />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="whitespace-nowrap">Phản ứng của cá</Label>
                      <select
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                        value={fishBehavior}
                        onChange={(e) =>
                          setFishBehavior(e.target.value as FishBehaviorStatus)
                        }
                      >
                        <option value="normal">Bình thường</option>
                        <option value="avoiding_probe">Né tránh đầu đo</option>
                        <option value="surface_gasping">Nổi đầu đớp khí</option>
                        <option value="erratic">Giật mình / bơi loạn</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="whitespace-nowrap">Người kiểm tra</Label>
                      <Input
                        value={safetyTech}
                        onChange={(e) => setSafetyTech(e.target.value)}
                        placeholder="Tên kỹ thuật viên"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Ghi chú hiện trường</Label>
                    <Textarea
                      rows={2}
                      value={safetyNotes}
                      onChange={(e) => setSafetyNotes(e.target.value)}
                      placeholder="Ghi tình trạng mối nối IP68, bùn bám màng DO, tình trạng cọc tiếp địa..."
                    />
                  </div>

                  <Button type="submit" disabled={submitting} className="w-full">
                    {submitting ? 'Đang lưu...' : 'Lưu Biên Bản Kiểm Tra An Toàn'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card
                className={
                  liveSafety.verdict === 'safe'
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : liveSafety.verdict === 'warning'
                    ? 'border-amber-500/50 bg-amber-500/5'
                    : 'border-destructive bg-destructive/10'
                }
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {liveSafety.verdict === 'safe' ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-destructive" />
                    )}
                    Kết luận tự động: {liveSafety.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div>
                    <p className="font-semibold mb-1">Chẩn đoán kỹ thuật:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      {liveSafety.reasons.map((r, idx) => (
                        <li key={idx}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold mb-1">Khuyến nghị xử lý:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      {liveSafety.actions.map((a, idx) => (
                        <li key={idx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Lịch sử Kiểm tra Rò điện & Bảo trì gần đây</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 max-h-[300px] overflow-y-auto">
                  {maintenanceLogs.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Chưa có biên bản bảo trì nào. Hãy điền thông số đo ở biểu mẫu bên trái để lưu lần kiểm tra đầu tiên.
                    </p>
                  ) : (
                    maintenanceLogs.map((log) => (
                      <div key={log.id} className="rounded-md border p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{log.device_code}</span>
                          <Badge
                            variant={
                              log.safety_verdict === 'safe' ? 'secondary' : 'destructive'
                            }
                          >
                            {log.safety_verdict === 'safe'
                              ? 'An toàn'
                              : log.safety_verdict === 'warning'
                              ? 'Cảnh báo'
                              : 'Nguy hiểm'}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground">
                          AC: {log.stray_voltage_ac_mv ?? '-'} mV | DC:{' '}
                          {log.stray_voltage_dc_mv ?? '-'} mV | Cách điện:{' '}
                          {log.insulation_mohm ?? '-'} MΩ | Cá: {log.fish_behavior}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(log.performed_at).toLocaleString('vi-VN')}
                          {log.technician ? ` • KTV: ${log.technician}` : ''}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* ================= TAB 2: TÍNH DIỆN TÍCH ĐO M²/THIẾT BỊ ================= */}
        <TabsContent value="coverage" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Tính Số Trạm Cảm Biến & Diện Tích Đại Diện (m²/Thiết bị)</CardTitle>
                <CardDescription>
                  Cảm biến nước chỉ đo tại 1 điểm vật lý. Diện tích đại diện phụ thuộc vào khả năng quạt nước trộn đều Oxy hòa tan (DO).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {ponds.length > 0 && (
                  <div className="space-y-1.5">
                    <Label>Chọn nhanh từ Ao nuôi thực tế trong hệ thống</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      value={selectedCoveragePondId}
                      onChange={(e) => {
                        const pid = e.target.value
                        setSelectedCoveragePondId(pid)
                        const found = ponds.find((p) => p.id === pid)
                        if (found?.area) setAreaM2(String(found.area))
                      }}
                    >
                      {ponds.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} - {p.name} ({p.area ?? 1000} m²)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Diện tích mặt nước ao (m²)</Label>
                    <Input
                      type="number"
                      value={areaM2}
                      onChange={(e) => setAreaM2(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Độ sâu trung bình (cm)</Label>
                    <Input
                      type="number"
                      value={depthCm}
                      onChange={(e) => setDepthCm(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Mức độ quạt nước / sục khí đáy</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      value={aeration}
                      onChange={(e) => setAeration(e.target.value as AerationLevel)}
                    >
                      <option value="high">Mạnh — Quạt nước tạo dòng chảy tròn đều</option>
                      <option value="medium">Trung bình — Có quạt nước định kỳ</option>
                      <option value="low">Yếu / Ao đất tĩnh ít quạt</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Hình dáng ao</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      value={pondShape}
                      onChange={(e) => setPondShape(e.target.value as PondShape)}
                    >
                      <option value="compact">Ao tròn / vuông gọn (dễ trộn đều)</option>
                      <option value="elongated">Ao chữ nhật dài hẹp (dễ lệch 2 đầu)</option>
                      <option value="irregular">Ao nhiều góc khuất / eo ngách</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border p-3">
                  <Label className="text-sm font-normal">
                    Nuôi mật độ cao / thâm canh (tiêu thụ DO mạnh về đêm 3h–6h sáng)
                  </Label>
                  <Switch checked={intensive} onCheckedChange={setIntensive} />
                </div>

                <div className="rounded-lg border bg-muted/40 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">Số trạm đo khuyến nghị:</span>
                    <Badge className="text-sm px-3 py-0.5">
                      {liveCoverage.recommendedStations} thiết bị
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    • Ngưỡng đại diện tối đa trong điều kiện này:{' '}
                    <strong>
                      {liveCoverage.maxRepresentativeM2PerProbe.toLocaleString('vi-VN')} m²/thiết bị
                    </strong>
                    <br />• Diện tích phụ trách thực tế:{' '}
                    <strong>
                      {liveCoverage.effectiveM2PerStation.toLocaleString('vi-VN')} m²/thiết bị
                    </strong>
                    <br />• Thông số quyết định giới hạn: {liveCoverage.limitingParameter}
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Sơ đồ Vị trí Đặt Trạm Đo Trong Ao</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {liveCoverage.placements.map((st) => (
                    <div key={st.stationIndex} className="rounded-md border p-3 text-xs space-y-1">
                      <p className="font-semibold text-sm text-primary">
                        Trạm #{st.stationIndex}: {st.role}
                      </p>
                      <p>• Vị trí: {st.location}</p>
                      <p className="text-muted-foreground">• Độ sâu lắp đầu đo: {st.depthNote}</p>
                    </div>
                  ))}
                  <p className="text-xs text-amber-700 dark:text-amber-400 pt-1">
                    {liveCoverage.surveyWarning}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Công cụ Kiểm chứng Thực địa (Đo Lưới 5h Sáng bằng Máy Cầm Tay)
                  </CardTitle>
                  <CardDescription>
                    Nhập các giá trị DO (mg/L) và Nhiệt độ (°C) đo tại các góc ao cách nhau bằng dấu phẩy để biết chắc 1 thiết bị có đủ không:
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">DO các ô lưới lúc 5h sáng (mg/L)</Label>
                      <Input
                        value={gridDoInput}
                        onChange={(e) => setGridDoInput(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Nhiệt độ các ô lúc 14h chiều (°C)</Label>
                      <Input
                        value={gridTempInput}
                        onChange={(e) => setGridTempInput(e.target.value)}
                      />
                    </div>
                  </div>
                  <div
                    className={`rounded-md border p-3 text-xs ${
                      liveGridSurvey.singleProbeOk
                        ? 'border-emerald-500/40 bg-emerald-500/5'
                        : 'border-amber-500/40 bg-amber-500/10'
                    }`}
                  >
                    <p className="font-semibold mb-1">
                      Độ lệch thực đo: ΔDO = {liveGridSurvey.doDelta.toFixed(2)} mg/L | ΔT ={' '}
                      {liveGridSurvey.tempDelta.toFixed(2)}°C
                    </p>
                    <p>{liveGridSurvey.recommendation}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* ================= TAB 3: ĐA THIẾT BỊ / AO & PIN, SÓNG ================= */}
        <TabsContent value="devices" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Gắn Thêm Trạm Đo Vào Ao
                </CardTitle>
                <CardDescription>
                  Hỗ trợ gắn 2–4 thiết bị trên cùng 1 ao lớn và cấp API key riêng từng trạm.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegisterDevice} className="space-y-3">
                  <div className="space-y-1">
                    <Label>Chọn Ao nuôi</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      value={newDevPondId}
                      onChange={(e) => setNewDevPondId(e.target.value)}
                      required
                    >
                      {ponds.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} - {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Mã thiết bị (deviceId trong firmware)</Label>
                    <Input
                      value={newDevCode}
                      onChange={(e) => setNewDevCode(e.target.value)}
                      placeholder="VD: ESP32-AO01-P2"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Tên gợi nhớ</Label>
                    <Input
                      value={newDevName}
                      onChange={(e) => setNewDevName(e.target.value)}
                      placeholder="VD: Trạm 2 - Góc cống xả"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label>Độ sâu (cm)</Label>
                      <Input
                        type="number"
                        value={newDevDepth}
                        onChange={(e) => setNewDevDepth(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Nguồn cấp</Label>
                      <select
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-2 py-1 text-xs"
                        value={newDevPower}
                        onChange={(e) => setNewDevPower(e.target.value)}
                      >
                        <option value="solar_12v">Solar + Pin 12V SELV</option>
                        <option value="battery_dc">Pin DC độc lập</option>
                        <option value="isolated_ac_dc">Adapter cách ly</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>Vị trí đặt trong ao</Label>
                    <Input
                      value={newDevPos}
                      onChange={(e) => setNewDevPos(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>API Key riêng thiết bị (tùy chọn)</Label>
                    <Input
                      value={newDevApiKey}
                      onChange={(e) => setNewDevApiKey(e.target.value)}
                      placeholder="Để trống nếu dùng key chung"
                    />
                  </div>
                  <div className="flex items-center justify-between rounded border p-2">
                    <Label className="text-xs font-normal">Đã có mạch cách ly Galvanic</Label>
                    <Switch checked={newDevIsolated} onCheckedChange={setNewDevIsolated} />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full">
                    Đăng ký Trạm Đo
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Danh sách Thiết bị & Chẩn đoán Pin / Sóng</CardTitle>
                <CardDescription>
                  Khi nhúng đầu đo vào dung dịch chuẩn để hiệu chỉnh, hãy bật &quot;Chế độ Bảo trì&quot; để tạm ngưng bắn cảnh báo giả cho ao.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {unifiedDevices.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Chưa có thiết bị nào.</p>
                ) : (
                  unifiedDevices.map((dev) => {
                    const tele = dev.telemetry
                    const lastMin = tele?.measured_at
                      ? Math.round(
                          (Date.now() - new Date(tele.measured_at).getTime()) / 60000
                        )
                      : null
                    const isOffline = lastMin == null || lastMin > 30

                    return (
                      <div
                        key={dev.device_code}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{dev.device_code}</span>
                            <Badge variant="outline">{dev.pondLabel}</Badge>
                            <Badge
                              variant={
                                dev.status === 'maintenance'
                                  ? 'destructive'
                                  : isOffline
                                  ? 'outline'
                                  : 'secondary'
                              }
                            >
                              {dev.status === 'maintenance'
                                ? 'Đang bảo trì'
                                : isOffline
                                ? 'Chưa gửi tin gần đây'
                                : 'Online'}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Vị trí: {dev.position_label} • Sâu {dev.depth_cm} cm • Nguồn:{' '}
                            {dev.power_source}
                          </p>
                          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <BatteryCharging className="h-3.5 w-3.5" />
                              Pin:{' '}
                              {tele?.battery != null ? `${Number(tele.battery).toFixed(0)}%` : 'Chưa báo'}
                            </span>
                            <span className="flex items-center gap-1">
                              <Wifi className="h-3.5 w-3.5" />
                              Sóng:{' '}
                              {tele?.signal_rssi != null ? `${tele.signal_rssi} dBm` : 'Chưa báo'}
                            </span>
                            <span>
                              Chất lượng số:{' '}
                              <strong>{tele?.quality_flag ?? 'good'}</strong>
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleToggleMaintenanceMode(dev.device_code, dev.status)
                          }
                        >
                          {dev.status === 'maintenance'
                            ? 'Kết thúc bảo trì'
                            : 'Chuyển sang Bảo trì'}
                        </Button>
                      </div>
                    )
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ================= TAB 4: LỊCH HIỆU CHUẨN & VỆ SINH ================= */}
        <TabsContent value="calibration" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Ghi nhận Hiệu chuẩn Đầu đo (pH / DO / Độ mặn / Nhiệt độ)</CardTitle>
                <CardDescription>
                  Đầu đo quá hạn hiệu chuẩn sẽ tự động được gắn nhãn `suspect` khi nhận dữ liệu để cảnh báo người vận hành vệ sinh bùn/rong rêu.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveCalibration} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Mã thiết bị</Label>
                      <Input
                        value={calDeviceCode}
                        onChange={(e) => setCalDeviceCode(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Loại đầu đo</Label>
                      <select
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                        value={calSensorType}
                        onChange={(e) => setCalSensorType(e.target.value as any)}
                      >
                        <option value="ph">Đầu đo pH (chuẩn 4.01 / 6.86 / 9.18)</option>
                        <option value="do">Đầu đo Oxy hòa tan DO (mg/L)</option>
                        <option value="salinity">Đầu đo Độ mặn / EC (ppt)</option>
                        <option value="temperature">Đầu đo Nhiệt độ (°C)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label className="whitespace-nowrap">Giá trị chuẩn</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={calRefVal}
                        onChange={(e) => setCalRefVal(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="whitespace-nowrap">Trước hiệu chỉnh</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={calMeasVal}
                        onChange={(e) => setCalMeasVal(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="whitespace-nowrap">Chu kỳ (ngày)</Label>
                      <Input
                        type="number"
                        value={calValidDays}
                        onChange={(e) => setCalValidDays(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Kỹ thuật viên thực hiện</Label>
                    <Input
                      value={calTech}
                      onChange={(e) => setCalTech(e.target.value)}
                      placeholder="Tên người hiệu chuẩn"
                    />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full">
                    Lưu Kết Quả Hiệu Chuẩn
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Sổ Theo Dõi Độ Trôi (Drift) & Hạn Hiệu Chuẩn</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 max-h-[380px] overflow-y-auto">
                {calibrations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Chưa có lịch sử hiệu chuẩn đầu đo. Khuyến nghị: vệ sinh rong rêu 7 ngày/lần, hiệu chuẩn pH & DO màng điện hóa 14 ngày/lần.
                  </p>
                ) : (
                  calibrations.map((c) => {
                    const isOverdue =
                      c.next_due_at && new Date(c.next_due_at).getTime() < Date.now()
                    const drift = Number(
                      c.drift_offset ?? c.measured_value - c.reference_value
                    )
                    return (
                      <div key={c.id} className="rounded-md border p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">
                            {c.device_code} • Đầu đo {String(c.sensor_type).toUpperCase()}
                          </span>
                          <Badge variant={isOverdue ? 'destructive' : 'secondary'}>
                            {isOverdue ? 'Quá hạn hiệu chuẩn' : 'Còn hạn'}
                          </Badge>
                        </div>
                        <p>
                          Chuẩn: {c.reference_value} | Trước chỉnh: {c.measured_value} | Độ trôi:{' '}
                          <strong>
                            {drift >= 0 ? `+${drift.toFixed(2)}` : drift.toFixed(2)}
                          </strong>
                        </p>
                        <p className="text-muted-foreground">
                          Hạn tiếp theo:{' '}
                          {c.next_due_at
                            ? new Date(c.next_due_at).toLocaleDateString('vi-VN')
                            : '-'}
                        </p>
                      </div>
                    )
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
