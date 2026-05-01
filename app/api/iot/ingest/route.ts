import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

type IngestPayload = {
  deviceId: string
  pondId: string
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
  if (!payload.pondId?.trim()) return 'pondId is required'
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
}

function buildAlertCandidates(
  reading: { ph: number; dissolved_oxygen: number; temperature: number; salinity: number },
  species: { ph_min: number; ph_max: number; do_min: number; temp_min: number; temp_max: number } | null
): AlertCandidate[] {
  // Ngưỡng mặc định nếu ao chưa gắn với loài
  const defaults = {
    ph: { min: 7.0, max: 8.5 },
    do: { min: 4.0, max: 20.0 },
    temperature: { min: 25.0, max: 32.0 },
    salinity: { min: 5.0, max: 25.0 },
  }

  const limits = species
    ? {
        ph: { min: species.ph_min, max: species.ph_max },
        do: { min: species.do_min, max: 20.0 }, // do_max không có trong schema → dùng mặc định
        temperature: { min: species.temp_min, max: species.temp_max },
        salinity: { min: defaults.salinity.min, max: defaults.salinity.max },
      }
    : defaults

  const candidates: AlertCandidate[] = []

  if (!inRange(reading.ph, limits.ph.min, limits.ph.max)) {
    candidates.push({
      type: 'ph',
      value: reading.ph,
      min: limits.ph.min,
      max: limits.ph.max,
      message: `pH = ${reading.ph.toFixed(2)} vượt ngưỡng`,
    })
  }
  if (!inRange(reading.dissolved_oxygen, limits.do.min, limits.do.max)) {
    candidates.push({
      type: 'do',
      value: reading.dissolved_oxygen,
      min: limits.do.min,
      max: limits.do.max,
      message: `DO = ${reading.dissolved_oxygen.toFixed(2)} mg/L vượt ngưỡng`,
    })
  }
  if (!inRange(reading.temperature, limits.temperature.min, limits.temperature.max)) {
    candidates.push({
      type: 'temperature',
      value: reading.temperature,
      min: limits.temperature.min,
      max: limits.temperature.max,
      message: `Nhiệt độ = ${reading.temperature.toFixed(2)}°C vượt ngưỡng`,
    })
  }
  if (!inRange(reading.salinity, limits.salinity.min, limits.salinity.max)) {
    candidates.push({
      type: 'salinity',
      value: reading.salinity,
      min: limits.salinity.min,
      max: limits.salinity.max,
      message: `Độ mặn = ${reading.salinity.toFixed(2)} ppt vượt ngưỡng`,
    })
  }

  return candidates
}

async function processAlerts(
  pondId: string,
  reading: { ph: number; dissolved_oxygen: number; temperature: number; salinity: number },
  measuredAt: Date
) {
  // 1. Lấy thông tin ao (tên + loài) để sinh cảnh báo có ý nghĩa
  const { data: pondData } = await supabaseServer
    .from('ponds')
    .select('id, name, code, species(ph_min, ph_max, do_min, temp_min, temp_max)')
    .eq('id', pondId)
    .single()

  if (!pondData) return // Ao không tồn tại, bỏ qua

  const pondName = pondData.name || pondData.code || pondId
  const species = pondData.species as any ?? null

  const candidates = buildAlertCandidates(reading, species)

  // 2. Với mỗi loại cảnh báo: xóa bản ghi cũ của cùng ao + cùng loại, rồi tạo mới
  //    (tránh tích lũy hàng chục cảnh báo trùng lặp)
  for (const candidate of candidates) {
    const severity: 'warning' | 'error' =
      candidate.type === 'ph' || candidate.type === 'temperature' ? 'error' : 'warning'

    // Xóa cảnh báo cũ cùng loại của ao này
    await supabaseServer
      .from('alerts')
      .delete()
      .eq('pond_id', pondId)
      .eq('type', candidate.type)

    // Tạo cảnh báo mới
    await supabaseServer.from('alerts').insert({
      pond_id: pondId,
      pond_name: pondName,
      type: candidate.type,
      message: candidate.message,
      value: candidate.value,
      min_threshold: candidate.min,
      max_threshold: candidate.max,
      severity,
      created_at: measuredAt.toISOString(),
    })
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

  const measuredAt = body.measuredAt ? new Date(body.measuredAt) : new Date()

  // Bước 1: Lưu sensor reading vào DB
  const { error } = await supabaseServer.from('sensor_readings').insert({
    device_id: body.deviceId!.trim(),
    pond_id: body.pondId!.trim(),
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
    body.pondId!.trim(),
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
