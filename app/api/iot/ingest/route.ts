import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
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

async function resolvePondId(rawPondId: string | undefined, deviceId: string): Promise<string | null> {
  const candidate = rawPondId?.trim() ?? ''

  // 1) Try exact ID match first.
  if (candidate) {
    const { data: pondById } = await supabaseServer
      .from('ponds')
      .select('id')
      .eq('id', candidate)
      .is('deleted_at', null)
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
      .maybeSingle()

    if (pondByCode?.id) return pondByCode.id
  }

  // 3) Pond was linked to a physical device when created (ponds.iot_device_id).
  const devTrim = deviceId.trim()
  if (devTrim) {
    const { data: pondByBoundDevice, error: bindErr } = await supabaseServer
      .from('ponds')
      .select('id')
      .eq('iot_device_id', devTrim)
      .is('deleted_at', null)
      .maybeSingle()

    if (pondByBoundDevice?.id) return pondByBoundDevice.id

    const bindCode = (bindErr as { code?: string } | null)?.code
    if (bindErr && bindCode && bindCode !== 'PGRST116' && bindCode !== 'PGRST204') {
      console.warn('[IoT Ingest] iot_device_id lookup:', bindErr)
    }
  }

  // 4) Final fallback from device ID convention: ESP32-AO01 -> A01.
  const fallbackCode = derivePondCodeFromDeviceId(deviceId)
  if (!fallbackCode) return null

  const { data: pondByDeviceCode } = await supabaseServer
    .from('ponds')
    .select('id')
    .eq('code', fallbackCode)
    .is('deleted_at', null)
    .maybeSingle()

  return pondByDeviceCode?.id ?? null
}

// ============================================================
// Alert generation logic
// So sánh giá trị thực tế với ngưỡng từ bảng species của ao
// ============================================================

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
  // Ngưỡng mặc định nếu ao chưa gắn với loài
  const defaults = {
    ph: { min: 7.0, max: 8.5 },
    do: { min: 4.0, max: 20.0 },
    temperature: { min: 25.0, max: 32.0 },
    salinity: { min: 5.0, max: 25.0 },
  }

  // Ưu tiên: Ngưỡng riêng của Ao > Ngưỡng của Loài > Mặc định
  const resolve = (
    type: 'ph' | 'do' | 'temperature' | 'salinity',
    speciesMin?: number,
    speciesMax?: number
  ) => {
    const ov = pondOverrides?.[type]
    const min = (ov?.min != null && Number.isFinite(Number(ov.min)))
      ? Number(ov.min)
      : (speciesMin != null ? speciesMin : defaults[type].min)
    const max = (ov?.max != null && Number.isFinite(Number(ov.max)))
      ? Number(ov.max)
      : (speciesMax != null ? speciesMax : defaults[type].max)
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
      severity: 'error'
    })
  }
  if (!inRange(reading.dissolved_oxygen, limits.do.min, limits.do.max)) {
    candidates.push({
      type: 'do',
      value: reading.dissolved_oxygen,
      min: limits.do.min,
      max: limits.do.max,
      message: `DO = ${reading.dissolved_oxygen.toFixed(2)} mg/L vượt ngưỡng`,
      severity: 'error'
    })
  }
  if (!inRange(reading.temperature, limits.temperature.min, limits.temperature.max)) {
    candidates.push({
      type: 'temperature',
      value: reading.temperature,
      min: limits.temperature.min,
      max: limits.temperature.max,
      message: `Nhiệt độ = ${reading.temperature.toFixed(2)}°C vượt ngưỡng`,
      severity: 'error'
    })
  }
  if (!inRange(reading.salinity, limits.salinity.min, limits.salinity.max)) {
    candidates.push({
      type: 'salinity',
      value: reading.salinity,
      min: limits.salinity.min,
      max: limits.salinity.max,
      message: `Độ mặn = ${reading.salinity.toFixed(2)} ppt vượt ngưỡng`,
      severity: 'error'
    })
  }

  return candidates
}

async function processAlerts(
  pondId: string,
  reading: { ph: number; dissolved_oxygen: number; temperature: number; salinity: number },
  measuredAt: Date
) {
  const logFile = path.join(process.cwd(), 'ingest_debug.log')
  // 1. Lấy thông tin ao (tên + loài + ngưỡng tùy chỉnh của ao)
  const { data: pondData } = await supabaseServer
    .from('ponds')
    .select('id, name, code, user_id, ph_min, ph_max, do_min, do_max, temp_min, temp_max, salinity_min, salinity_max, species(ph_min, ph_max, do_min, temp_min, temp_max)')
    .eq('id', pondId)
    .is('deleted_at', null)
    .single()

  if (!pondData) {
    console.error(`[IoT Ingest] Pond not found for id=${pondId}. Check if RLS is blocking supabaseServer (anon key) or if pond exists.`);
    return 
  }

  const pondName = pondData.name || pondData.code || pondId
  const species = pondData.species as any ?? null

  // Ngưỡng tùy chỉnh của ao (ưu tiên cao nhất)
  const pondOverrides = {
    ph: { min: pondData.ph_min, max: pondData.ph_max },
    do: { min: pondData.do_min, max: pondData.do_max },
    temperature: { min: pondData.temp_min, max: pondData.temp_max },
    salinity: { min: pondData.salinity_min, max: pondData.salinity_max },
  }

  const candidates = buildAlertCandidates(reading, species, pondOverrides)
  fs.appendFileSync(logFile, `[${new Date().toISOString()}] Processing pondId=${pondId} candidates=${candidates.length}\n`)

  // 2. Với mỗi loại cảnh báo: xóa bản ghi cũ của cùng ao + cùng loại, rồi tạo mới
  //    (tránh tích lũy hàng chục cảnh báo trùng lặp)
  for (const candidate of candidates) {
    // Xóa cảnh báo cũ cùng loại của ao này
    await supabaseServer
      .from('alerts')
      .delete()
      .eq('pond_id', pondId)
      .eq('type', candidate.type)

    // Tạo cảnh báo mới
    const { error: insError } = await supabaseServer.from('alerts').insert({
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
    
    if (insError) {
      fs.appendFileSync(logFile, `[${new Date().toISOString()}] Insert Error: ${JSON.stringify(insError)}\n`)
    } else {
      fs.appendFileSync(logFile, `[${new Date().toISOString()}] Inserted alert for ${candidate.type}\n`)
    }
  }

  // 3. Nếu thông số trở lại bình thường → xóa cảnh báo cũ của loại đó
  const alertedTypes = new Set(candidates.map((c) => c.type))
  const allTypes: Array<'ph' | 'do' | 'temperature' | 'salinity'> = ['ph', 'do', 'temperature', 'salinity']
  for (const type of allTypes) {
    if (!alertedTypes.has(type)) {
      // Xóa cảnh báo cũ nếu thông số đã trở về bình thường
      await supabaseServer
        .from('alerts')
        .delete()
        .eq('pond_id', pondId)
        .eq('type', type)
    }
  }
}

export async function POST(request: Request) {
  const apiKey = request.headers.get('x-api-key')
  const expectedApiKey = process.env.IOT_INGEST_API_KEY

  if (expectedApiKey && apiKey !== expectedApiKey) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as Partial<IngestPayload>
  const validationError = validatePayload(body)

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 })
  }

  const resolvedPondId = await resolvePondId(body.pondId, body.deviceId!)
  if (!resolvedPondId) {
    return NextResponse.json(
      {
        error:
          `Cannot resolve pond from pondId=${body.pondId ?? '(empty)'} deviceId=${body.deviceId}. ` +
          'Use valid pond id / pond code (A01..A99) or deviceId pattern AOxx.',
      },
      { status: 400 }
    )
  }

  const measuredAt = body.measuredAt ? new Date(body.measuredAt) : new Date()

  // Bước 1: Lưu sensor reading vào DB
  const { error } = await supabaseServer.from('sensor_readings').insert({
    device_id: body.deviceId!.trim(),
    pond_id: resolvedPondId,
    measured_at: measuredAt.toISOString(),
    ph: toNumber(body.ph),
    dissolved_oxygen: toNumber(body.dissolvedOxygen),
    temperature: toNumber(body.temperature),
    salinity: toNumber(body.salinity),
    battery: body.battery == null ? null : toNumber(body.battery),
    signal_rssi: body.signalRssi == null ? null : toNumber(body.signalRssi),
    quality_flag: body.qualityFlag ?? 'good',
  })

  if (error) {
    return NextResponse.json(
      { error: 'Failed to ingest sensor reading', details: error.message },
      { status: 500 }
    )
  }

  // Bước 2: Tự động sinh / cập nhật / xóa cảnh báo dựa trên ngưỡng
  await processAlerts(
    resolvedPondId,
    {
      ph: toNumber(body.ph),
      dissolved_oxygen: toNumber(body.dissolvedOxygen),
      temperature: toNumber(body.temperature),
      salinity: toNumber(body.salinity),
    },
    measuredAt
  ).catch((err) => {
    // Không để lỗi alert block việc ingest data
    console.error('[IoT Ingest] Failed to process alerts:', err)
  })

  return NextResponse.json({ ok: true })
}
