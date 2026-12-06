import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { detectSensorQuality } from '@/utils/iot-quality-safety'
import fs from 'fs'
import path from 'path'

type IngestPayload = {
  deviceId: string
  pondId?: string
  measuredAt?: string
  ph: number
  dissolvedOxygen: number
  temperature: number
  salinity: number
  battery?: number | null
  signalRssi?: number | null
  qualityFlag?: 'good' | 'suspect' | 'error'
}

const toNumber = (value: unknown) => Number(value)

const inRange = (value: number, min: number, max: number) =>
  Number.isFinite(value) && value >= min && value <= max

function validatePayload(payload: Partial<IngestPayload>): string | null {
  if (!payload.deviceId?.trim()) return 'deviceId is required'
  if (!inRange(toNumber(payload.ph), 0, 14)) return 'ph must be between 0 and 14'
  if (!inRange(toNumber(payload.dissolvedOxygen), 0, 30)) {
    return 'dissolvedOxygen must be between 0 and 30'
  }
  if (!inRange(toNumber(payload.temperature), -5, 60)) {
    return 'temperature must be between -5 and 60'
  }
  if (!inRange(toNumber(payload.salinity), 0, 60)) {
    return 'salinity must be between 0 and 60'
  }
  return null
}

function derivePondCodeFromDeviceId(deviceId?: string | null): string | null {
  const raw = (deviceId ?? '').toUpperCase().replace(/\s+/g, '')
  if (!raw) return null
  const match = raw.match(/AO0*(\d{1,2})/)
  if (!match) return null
  return `A${match[1].padStart(2, '0')}`
}

type DeviceIngestLookup = {
  found: boolean
  pond_id: string | null
  status: string | null
  has_custom_key: boolean
  key_valid: boolean
  has_overdue_calibration: boolean
}

async function lookupDeviceForIngest(
  deviceId: string,
  apiKey: string | null
): Promise<DeviceIngestLookup | null> {
  try {
    const { data, error } = await supabaseServer.rpc('lookup_device_for_ingest', {
      p_device_code: deviceId.trim(),
      p_api_key: apiKey ?? null,
    })

    if (!error && Array.isArray(data) && data.length > 0) {
      return data[0] as DeviceIngestLookup
    }
    return null
  } catch {
    return null
  }
}

async function resolvePondId(
  rawPondId: string | undefined,
  deviceId: string,
  registeredPondId?: string | null
): Promise<string | null> {
  if (registeredPondId) return registeredPondId

  const candidate = rawPondId?.trim() ?? ''

  // 1) Try exact ID match first.
  if (candidate) {
    const { data: pondById } = await supabaseServer
      .from('ponds')
      .select('id')
      .eq('id', candidate)
      .is('deleted_at', null)
      .limit(1)
      .maybeSingle()
    if (pondById?.id) return pondById.id
  }

  // 2) Accept code-like payloads from device, e.g. "A01", "AO01", "ao 1".
  if (candidate) {
    const upper = candidate.toUpperCase().replace(/\s+/g, '')
    const codeMatch = upper.match(/^(?:AO)?A?0*(\d{1,2})$/)
    const normalizedCode = codeMatch ? `A${codeMatch[1].padStart(2, '0')}` : upper

    const { data: pondByCode } = await supabaseServer
      .from('ponds')
      .select('id')
      .eq('code', normalizedCode)
      .is('deleted_at', null)
      .limit(1)
      .maybeSingle()

    if (pondByCode?.id) return pondByCode.id
  }

  // 3) Pond was linked to a physical device when created (ponds.iot_device_id).
  const devTrim = deviceId.trim()
  if (devTrim) {
    const { data: pondByBoundDevice } = await supabaseServer
      .from('ponds')
      .select('id')
      .eq('iot_device_id', devTrim)
      .is('deleted_at', null)
      .limit(1)
      .maybeSingle()

    if (pondByBoundDevice?.id) return pondByBoundDevice.id
  }

  // 4) Final fallback from device ID convention: ESP32-AO01 -> A01.
  const fallbackCode = derivePondCodeFromDeviceId(deviceId)
  if (!fallbackCode) return null

  const { data: pondByDeviceCode } = await supabaseServer
    .from('ponds')
    .select('id')
    .eq('code', fallbackCode)
    .is('deleted_at', null)
    .limit(1)
    .maybeSingle()

  return pondByDeviceCode?.id ?? null
}

async function checkOverdueCalibration(deviceId: string): Promise<boolean> {
  try {
    const { data, error } = await supabaseServer
      .from('sensor_calibrations')
      .select('next_due_at')
      .eq('device_code', deviceId.trim())
      .lt('next_due_at', new Date().toISOString())
      .limit(1)

    if (error || !data) return false
    return data.length > 0
  } catch {
    return false
  }
}

type AlertCandidate = {
  type: 'ph' | 'do' | 'temperature' | 'salinity'
  value: number
  min: number
  max: number
  message: string
  severity: 'warning' | 'error'
}

function buildAlertCandidates(
  reading: { ph: number; dissolved_oxygen: number; temperature: number; salinity: number },
  species: { ph_min: number; ph_max: number; do_min: number; temp_min: number; temp_max: number } | null,
  pondOverrides?: {
    ph: { min: number | null; max: number | null }
    do: { min: number | null; max: number | null }
    temperature: { min: number | null; max: number | null }
    salinity: { min: number | null; max: number | null }
  }
): AlertCandidate[] {
  const defaults = {
    ph: { min: 7.0, max: 8.5 },
    do: { min: 4.0, max: 20.0 },
    temperature: { min: 25.0, max: 32.0 },
    salinity: { min: 5.0, max: 25.0 },
  }

  const resolve = (
    type: 'ph' | 'do' | 'temperature' | 'salinity',
    speciesMin?: number,
    speciesMax?: number
  ) => {
    const ov = pondOverrides?.[type]
    const min =
      ov?.min != null && Number.isFinite(Number(ov.min))
        ? Number(ov.min)
        : speciesMin != null
        ? speciesMin
        : defaults[type].min
    const max =
      ov?.max != null && Number.isFinite(Number(ov.max))
        ? Number(ov.max)
        : speciesMax != null
        ? speciesMax
        : defaults[type].max
    return { min, max }
  }

  const limits = {
    ph: resolve('ph', species?.ph_min, species?.ph_max),
    do: resolve('do', species?.do_min, 20.0),
    temperature: resolve('temperature', species?.temp_min, species?.temp_max),
    salinity: resolve('salinity', undefined, undefined),
  }

  const candidates: AlertCandidate[] = []

  if (!inRange(reading.ph, limits.ph.min, limits.ph.max)) {
    candidates.push({
      type: 'ph',
      value: reading.ph,
      min: limits.ph.min,
      max: limits.ph.max,
      message: `pH = ${reading.ph.toFixed(2)} vượt ngưỡng`,
      severity: 'error',
    })
  }
  if (!inRange(reading.dissolved_oxygen, limits.do.min, limits.do.max)) {
    candidates.push({
      type: 'do',
      value: reading.dissolved_oxygen,
      min: limits.do.min,
      max: limits.do.max,
      message: `DO thấp nhất trong ao = ${reading.dissolved_oxygen.toFixed(2)} mg/L vượt ngưỡng an toàn`,
      severity: 'error',
    })
  }
  if (!inRange(reading.temperature, limits.temperature.min, limits.temperature.max)) {
    candidates.push({
      type: 'temperature',
      value: reading.temperature,
      min: limits.temperature.min,
      max: limits.temperature.max,
      message: `Nhiệt độ = ${reading.temperature.toFixed(2)}°C vượt ngưỡng`,
      severity: 'error',
    })
  }
  if (!inRange(reading.salinity, limits.salinity.min, limits.salinity.max)) {
    candidates.push({
      type: 'salinity',
      value: reading.salinity,
      min: limits.salinity.min,
      max: limits.salinity.max,
      message: `Độ mặn = ${reading.salinity.toFixed(2)} ppt vượt ngưỡng`,
      severity: 'error',
    })
  }

  return candidates
}

async function getWorstCasePondDo(pondId: string, currentDo: number): Promise<number> {
  try {
    const sinceIso = new Date(Date.now() - 30 * 60 * 1000).toISOString()
    const { data } = await supabaseServer
      .from('sensor_readings')
      .select('device_id, dissolved_oxygen, measured_at')
      .eq('pond_id', pondId)
      .gte('measured_at', sinceIso)
      .order('measured_at', { ascending: false })
      .limit(30)

    if (!data || data.length === 0) return currentDo
    const latestPerDevice = new Map<string, number>()
    for (const row of data) {
      if (row.device_id && !latestPerDevice.has(row.device_id)) {
        latestPerDevice.set(row.device_id, Number(row.dissolved_oxygen))
      }
    }
    const values = [currentDo, ...latestPerDevice.values()].filter((v) =>
      Number.isFinite(v)
    )
    return Math.min(...values)
  } catch {
    return currentDo
  }
}

async function processAlerts(
  pondId: string,
  deviceCode: string,
  reading: { ph: number; dissolved_oxygen: number; temperature: number; salinity: number },
  measuredAt: Date
) {
  const logFile = path.join(process.cwd(), 'ingest_debug.log')
  const { data: pondData } = await supabaseServer
    .from('ponds')
    .select(
      'id, name, code, user_id, ph_min, ph_max, do_min, do_max, temp_min, temp_max, salinity_min, salinity_max, species(ph_min, ph_max, do_min, temp_min, temp_max)'
    )
    .eq('id', pondId)
    .is('deleted_at', null)
    .single()

  if (!pondData) return

  const pondName = pondData.name || pondData.code || pondId
  const species = (pondData.species as any) ?? null

  // Khi ao lớn gắn nhiều trạm đo, cảnh báo DO luôn lấy theo trạm có DO THẤP NHẤT (không lấy trung bình)
  const worstCaseDo = await getWorstCasePondDo(pondId, reading.dissolved_oxygen)

  const pondOverrides = {
    ph: { min: pondData.ph_min, max: pondData.ph_max },
    do: { min: pondData.do_min, max: pondData.do_max },
    temperature: { min: pondData.temp_min, max: pondData.temp_max },
    salinity: { min: pondData.salinity_min, max: pondData.salinity_max },
  }

  const candidates = buildAlertCandidates(
    { ...reading, dissolved_oxygen: worstCaseDo },
    species,
    pondOverrides
  )

  for (const candidate of candidates) {
    await supabaseServer
      .from('alerts')
      .delete()
      .eq('pond_id', pondId)
      .eq('type', candidate.type)

    await supabaseServer.from('alerts').insert({
      user_id: pondData.user_id,
      pond_id: pondId,
      pond_name: pondName,
      type: candidate.type,
      message: candidate.message,
      value: candidate.value,
      min_threshold: candidate.min,
      max_threshold: candidate.max,
      severity: candidate.severity,
      created_at: measuredAt.toISOString(),
    })

    // Lưu lịch sử sự cố bất biến (chỉ mở 1 bản ghi sự cố mới nếu hiện chưa có sự cố đang mở cùng loại)
    try {
      const { data: openHist } = await supabaseServer
        .from('alert_history')
        .select('id')
        .eq('pond_id', pondId)
        .eq('type', candidate.type)
        .is('resolved_at', null)
        .limit(1)

      if (!openHist || openHist.length === 0) {
        await supabaseServer.from('alert_history').insert({
          user_id: pondData.user_id,
          pond_id: pondId,
          device_code: deviceCode,
          pond_name: pondName,
          type: candidate.type,
          message: candidate.message,
          value: candidate.value,
          min_threshold: candidate.min,
          max_threshold: candidate.max,
          severity: candidate.severity,
          created_at: measuredAt.toISOString(),
        })
      }
    } catch {
      // Bảng alert_history chưa được chạy migration thì bỏ qua êm
    }
  }

  const alertedTypes = new Set(candidates.map((c) => c.type))
  const allTypes: Array<'ph' | 'do' | 'temperature' | 'salinity'> = [
    'ph',
    'do',
    'temperature',
    'salinity',
  ]
  for (const type of allTypes) {
    if (!alertedTypes.has(type)) {
      await supabaseServer.from('alerts').delete().eq('pond_id', pondId).eq('type', type)
      try {
        await supabaseServer
          .from('alert_history')
          .update({ resolved_at: measuredAt.toISOString() })
          .eq('pond_id', pondId)
          .eq('type', type)
          .is('resolved_at', null)
      } catch {
        // ignore if table not migrated yet
      }
    }
  }

  try {
    fs.appendFileSync(
      logFile,
      `[${new Date().toISOString()}] Processed pondId=${pondId} device=${deviceCode} candidates=${candidates.length}\n`
    )
  } catch {
    // ignore file log error
  }
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<IngestPayload>
  const validationError = validatePayload(body)

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 })
  }

  const deviceCode = body.deviceId!.trim()
  const apiKey = request.headers.get('x-api-key')
  const expectedGlobalKey = process.env.IOT_INGEST_API_KEY?.trim()
  const deviceLookup = await lookupDeviceForIngest(deviceCode, apiKey)

  if (deviceLookup?.found && deviceLookup.status === 'retired') {
    return NextResponse.json(
      { error: 'Thiết bị đã ngừng sử dụng (retired) / bị thu hồi quyền gửi dữ liệu.' },
      { status: 403 }
    )
  }

  // Xác thực ưu tiên key riêng của từng thiết bị, nếu chưa gán thì dùng IOT_INGEST_API_KEY chung
  if (deviceLookup?.found && deviceLookup.has_custom_key) {
    if (!deviceLookup.key_valid) {
      return NextResponse.json({ error: 'Invalid device API key' }, { status: 401 })
    }
  } else if (expectedGlobalKey && apiKey !== expectedGlobalKey) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const resolvedPondId = await resolvePondId(
    body.pondId,
    deviceCode,
    deviceLookup?.pond_id
  )
  if (!resolvedPondId) {
    return NextResponse.json(
      {
        error:
          `Cannot resolve pond from pondId=${body.pondId ?? '(empty)'} deviceId=${deviceCode}. ` +
          'Register device in IoT Maintenance or use valid pond id / pond code (A01..A99).',
      },
      { status: 400 }
    )
  }

  const measuredAt = body.measuredAt ? new Date(body.measuredAt) : new Date()

  // Lấy 3 mẫu gần nhất của cùng thiết bị để tự động phát hiện đứng số (flatline) / nhảy số do rò điện (spike)
  const { data: recentRows } = await supabaseServer
    .from('sensor_readings')
    .select('ph, dissolved_oxygen, temperature, salinity, measured_at')
    .eq('device_id', deviceCode)
    .order('measured_at', { ascending: false })
    .limit(3)

  const overdueCal =
    deviceLookup?.has_overdue_calibration ?? (await checkOverdueCalibration(deviceCode))
  const currentSample = {
    ph: toNumber(body.ph),
    dissolved_oxygen: toNumber(body.dissolvedOxygen),
    temperature: toNumber(body.temperature),
    salinity: toNumber(body.salinity),
    measured_at: measuredAt.toISOString(),
  }

  const smartQuality = detectSensorQuality(
    currentSample,
    (recentRows as any[]) ?? [],
    overdueCal
  )

  const rank = { good: 0, suspect: 1, error: 2 } as const
  const clientFlag = body.qualityFlag ?? 'good'
  const finalQualityFlag =
    rank[smartQuality.qualityFlag] > rank[clientFlag]
      ? smartQuality.qualityFlag
      : clientFlag

  // Nếu thiết bị đang ở chế độ bảo trì (đang nhúng dung dịch chuẩn hiệu chỉnh), gắn suspect để không báo động giả
  const effectiveFlag =
    deviceLookup?.status === 'maintenance' && finalQualityFlag === 'good'
      ? 'suspect'
      : finalQualityFlag

  const { error } = await supabaseServer.from('sensor_readings').insert({
    device_id: deviceCode,
    pond_id: resolvedPondId,
    measured_at: measuredAt.toISOString(),
    ph: currentSample.ph,
    dissolved_oxygen: currentSample.dissolved_oxygen,
    temperature: currentSample.temperature,
    salinity: currentSample.salinity,
    battery: body.battery == null ? null : toNumber(body.battery),
    signal_rssi: body.signalRssi == null ? null : toNumber(body.signalRssi),
    quality_flag: effectiveFlag,
  })

  if (error) {
    return NextResponse.json(
      { error: 'Failed to ingest sensor reading', details: error.message },
      { status: 500 }
    )
  }

  // Không bắn cảnh báo ao nuôi nếu thiết bị đang ở chế độ bảo trì (maintenance) hoặc dữ liệu lỗi phần cứng (error)
  if (deviceLookup?.status !== 'maintenance' && effectiveFlag !== 'error') {
    await processAlerts(resolvedPondId, deviceCode, currentSample, measuredAt).catch(
      (err) => {
        console.error('[IoT Ingest] Failed to process alerts:', err)
      }
    )
  }

  return NextResponse.json({
    ok: true,
    qualityFlag: effectiveFlag,
    anomalies: smartQuality.anomalies,
  })
}
