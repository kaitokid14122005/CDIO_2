import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

const inRange = (value: number, min: number, max: number) =>
  Number.isFinite(value) && value >= min && value <= max

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const pondId = searchParams.get('pondId')
  const limit = Math.min(Number(searchParams.get('limit') || '100'), 300)

  let query = supabaseServer
    .from('sensor_readings')
    .select(
      'id, pond_id, device_id, measured_at, ph, dissolved_oxygen, temperature, salinity, quality_flag'
    )
    .order('measured_at', { ascending: false })
    .limit(limit)

  if (pondId?.trim()) {
    query = query.eq('pond_id', pondId.trim())
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json(
      { error: 'Failed to fetch sensor readings', details: error.message },
      { status: 500 }
    )
  }

  const readings = data ?? []
  const pondIds = [...new Set(readings.map((item) => item.pond_id).filter(Boolean))]

  type PondMeta = {
    id: string
    code: string | null
    name: string | null
    species?: {
      ph_min: number
      ph_max: number
      do_min: number
      temp_min: number
      temp_max: number
    } | null
  }

  let pondMap = new Map<string, PondMeta>()
  if (pondIds.length > 0) {
    const { data: ponds } = await supabaseServer
      .from('ponds')
      .select('id, code, name, species(ph_min, ph_max, do_min, temp_min, temp_max)')
      .in('id', pondIds)

    for (const pond of ponds ?? []) {
      pondMap.set(pond.id, {
        id: pond.id,
        code: pond.code ?? null,
        name: pond.name ?? null,
        species: (pond as any).species ?? null,
      })
    }
  }

  // Build secondary map by pond code so orphaned readings can be recovered
  // from device naming convention (e.g. ESP32-AO01 -> pond code A01).
  const { data: allPonds } = await supabaseServer
    .from('ponds')
    .select('id, code, name, status, species(ph_min, ph_max, do_min, temp_min, temp_max)')
  const pondByCode = new Map<string, PondMeta>()
  for (const pond of allPonds ?? []) {
    const code = (pond.code ?? '').trim().toUpperCase()
    if (code) {
      pondByCode.set(code, {
        id: pond.id,
        code: pond.code ?? null,
        name: pond.name ?? null,
        species: (pond as any).species ?? null,
      })
    }
  }

  const derivePondByDeviceId = (deviceId?: string | null) => {
    const raw = (deviceId ?? '').toUpperCase()
    if (!raw) return null
    const match = raw.match(/AO0*(\d{1,2})/)
    if (!match) return null
    const normalizedCode = `A${match[1].padStart(2, '0')}`
    return pondByCode.get(normalizedCode) ?? null
  }

  const resolveQualityFlag = (
    item: {
      ph: number
      dissolved_oxygen: number
      temperature: number
      salinity: number
      quality_flag: 'good' | 'suspect' | 'error'
    },
    pond: PondMeta | null
  ) => {
    const defaults = {
      ph: { min: 7.0, max: 8.5 },
      do: { min: 4.0, max: 20.0 },
      temperature: { min: 25.0, max: 32.0 },
      salinity: { min: 5.0, max: 25.0 },
    }

    const limits = pond?.species
      ? {
          ph: { min: pond.species.ph_min, max: pond.species.ph_max },
          do: { min: pond.species.do_min, max: 20.0 },
          temperature: { min: pond.species.temp_min, max: pond.species.temp_max },
          salinity: defaults.salinity,
        }
      : defaults

    const hasWarning =
      !inRange(item.ph, limits.ph.min, limits.ph.max) ||
      !inRange(item.dissolved_oxygen, limits.do.min, limits.do.max) ||
      !inRange(item.temperature, limits.temperature.min, limits.temperature.max) ||
      !inRange(item.salinity, limits.salinity.min, limits.salinity.max)

    if (hasWarning) return 'suspect'
    return item.quality_flag
  }

  return NextResponse.json({
    data: readings.map((item) => {
      const pond = pondMap.get(item.pond_id) ?? derivePondByDeviceId(item.device_id) ?? null
      return {
        ...item,
        quality_flag: resolveQualityFlag(item, pond),
        pond,
      }
    }),
    activePonds: allPonds?.filter(p => (p as any).status === 'active' || (p as any).status === 'warning') ?? [],
  })
}
