import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { evaluateElectricalSafety } from '@/utils/iot-quality-safety'
import fs from 'fs'
import path from 'path'

function createUserSupabase(request: Request) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader) return null
  const token = authHeader.replace('Bearer ', '')
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  })
}

function isMissingTableError(err: any): boolean {
  if (!err) return false
  const code = String(err.code || '')
  const msg = String(err.message || '').toLowerCase()
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  )
}

export async function GET(request: Request) {
  const supabase = createUserSupabase(request)
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 1. Lấy toàn bộ ao nuôi của người dùng
  const { data: ponds } = await supabase
    .from('ponds')
    .select('id, code, name, area, status, iot_device_id')
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .order('code', { ascending: true })

  const userPonds = ponds ?? []
  const pondIds = userPonds.map((p) => p.id)

  // 2. Lấy telemetry mới nhất của từng thiết bị từ bảng sensor_readings có sẵn
  const latestTelemetryByDevice: Record<string, any> = {}
  if (pondIds.length > 0) {
    const { data: readings } = await supabase
      .from('sensor_readings')
      .select(
        'device_id, pond_id, measured_at, ph, dissolved_oxygen, temperature, salinity, battery, signal_rssi, quality_flag'
      )
      .in('pond_id', pondIds)
      .order('measured_at', { ascending: false })
      .limit(200)

    for (const r of readings ?? []) {
      const code = (r.device_id || '').trim()
      if (code && !latestTelemetryByDevice[code]) {
        latestTelemetryByDevice[code] = r
      }
    }
  }

  // 3. Đọc các bảng mới (nếu chưa chạy SQL migration thì trả cờ migrationRequired = true, không crash)
  let migrationRequired = false
  let devices: any[] = []
  let calibrations: any[] = []
  let maintenanceLogs: any[] = []
  let alertHistory: any[] = []

  const devRes = await supabase
    .from('iot_devices')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (devRes.error) {
    if (isMissingTableError(devRes.error)) migrationRequired = true
  } else {
    devices = devRes.data ?? []
  }

  const calRes = await supabase
    .from('sensor_calibrations')
    .select('*')
    .eq('user_id', user.id)
    .order('calibrated_at', { ascending: false })
    .limit(100)

  if (calRes.error) {
    if (isMissingTableError(calRes.error)) migrationRequired = true
  } else {
    calibrations = calRes.data ?? []
  }

  const logRes = await supabase
    .from('device_maintenance_logs')
    .select('*')
    .eq('user_id', user.id)
    .order('performed_at', { ascending: false })
    .limit(100)

  if (logRes.error) {
    if (isMissingTableError(logRes.error)) migrationRequired = true
  } else {
    maintenanceLogs = logRes.data ?? []
  }

  if (pondIds.length > 0) {
    const histRes = await supabase
      .from('alert_history')
      .select('*')
      .in('pond_id', pondIds)
      .order('created_at', { ascending: false })
      .limit(50)
    if (!histRes.error) {
      alertHistory = histRes.data ?? []
    }
  }

  let migrationSql = ''
  if (migrationRequired) {
    try {
      const sqlPath = path.join(
        process.cwd(),
        'scripts',
        'sql',
        'iot_device_maintenance_and_safety.sql'
      )
      migrationSql = fs.readFileSync(sqlPath, 'utf-8')
    } catch {
      migrationSql = ''
    }
  }

  return NextResponse.json({
    migrationRequired,
    migrationSql,
    ponds: userPonds,
    devices,
    calibrations,
    maintenanceLogs,
    alertHistory,
    latestTelemetryByDevice,
  })
}

export async function POST(request: Request) {
  const supabase = createUserSupabase(request)
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { entity, payload } = body as { entity: string; payload: any }

  if (entity === 'device') {
    const { data, error } = await supabase
      .from('iot_devices')
      .upsert(
        {
          user_id: user.id,
          pond_id: payload.pondId,
          device_code: String(payload.deviceCode || '').trim(),
          name: String(payload.name || payload.deviceCode || '').trim(),
          position_label:
            payload.positionLabel || 'Góc xa quạt nước (vùng DO thấp nhất)',
          depth_cm: Number(payload.depthCm) || 80,
          power_source: payload.powerSource || 'solar_12v',
          galvanic_isolation: Boolean(payload.galvanicIsolation ?? true),
          device_api_key: payload.deviceApiKey?.trim() || null,
          status: payload.status || 'active',
        },
        { onConflict: 'user_id,device_code' }
      )
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        {
          error: error.message,
          migrationRequired: isMissingTableError(error),
        },
        { status: isMissingTableError(error) ? 409 : 400 }
      )
    }
    return NextResponse.json({ ok: true, data })
  }

  if (entity === 'device_status') {
    const { data, error } = await supabase
      .from('iot_devices')
      .update({ status: payload.status })
      .eq('user_id', user.id)
      .eq('device_code', payload.deviceCode)
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: error.message, migrationRequired: isMissingTableError(error) },
        { status: isMissingTableError(error) ? 409 : 400 }
      )
    }
    return NextResponse.json({ ok: true, data })
  }

  if (entity === 'calibration') {
    const daysValid = Number(payload.validDays) || 14
    const nextDue = new Date(Date.now() + daysValid * 24 * 60 * 60 * 1000)

    const { data, error } = await supabase
      .from('sensor_calibrations')
      .insert({
        user_id: user.id,
        device_code: String(payload.deviceCode || '').trim(),
        pond_id: payload.pondId || null,
        sensor_type: payload.sensorType,
        calibrated_at: new Date().toISOString(),
        next_due_at: nextDue.toISOString(),
        reference_value: Number(payload.referenceValue),
        measured_value: Number(payload.measuredValue),
        technician: payload.technician || null,
        notes: payload.notes || null,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: error.message, migrationRequired: isMissingTableError(error) },
        { status: isMissingTableError(error) ? 409 : 400 }
      )
    }
    return NextResponse.json({ ok: true, data })
  }

  if (entity === 'maintenance_log') {
    const safety = evaluateElectricalSafety({
      strayVoltageAcMv:
        payload.strayVoltageAcMv === '' || payload.strayVoltageAcMv == null
          ? null
          : Number(payload.strayVoltageAcMv),
      strayVoltageDcMv:
        payload.strayVoltageDcMv === '' || payload.strayVoltageDcMv == null
          ? null
          : Number(payload.strayVoltageDcMv),
      insulationMohm:
        payload.insulationMohm === '' || payload.insulationMohm == null
          ? null
          : Number(payload.insulationMohm),
      rcd30maOk: Boolean(payload.rcd30maOk),
      crossProbeOk: Boolean(payload.crossProbeOk),
      fishBehavior: payload.fishBehavior || 'normal',
    })

    const { data, error } = await supabase
      .from('device_maintenance_logs')
      .insert({
        user_id: user.id,
        device_code: String(payload.deviceCode || '').trim(),
        pond_id: payload.pondId || null,
        performed_at: new Date().toISOString(),
        action: payload.action || 'safety_check',
        stray_voltage_ac_mv:
          payload.strayVoltageAcMv === '' || payload.strayVoltageAcMv == null
            ? null
            : Number(payload.strayVoltageAcMv),
        stray_voltage_dc_mv:
          payload.strayVoltageDcMv === '' || payload.strayVoltageDcMv == null
            ? null
            : Number(payload.strayVoltageDcMv),
        insulation_mohm:
          payload.insulationMohm === '' || payload.insulationMohm == null
            ? null
            : Number(payload.insulationMohm),
        rcd_30ma_ok: Boolean(payload.rcd30maOk),
        cross_probe_ok: Boolean(payload.crossProbeOk),
        fish_behavior: payload.fishBehavior || 'normal',
        safety_verdict: safety.verdict,
        technician: payload.technician || null,
        notes: payload.notes || null,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: error.message, migrationRequired: isMissingTableError(error), safety },
        { status: isMissingTableError(error) ? 409 : 400 }
      )
    }
    return NextResponse.json({ ok: true, data, safety })
  }

  return NextResponse.json({ error: 'Unsupported entity' }, { status: 400 })
}
