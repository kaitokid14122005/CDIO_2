import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

import { createClient } from '@supabase/supabase-js'

const inRange = (value: number, min: number, max: number) =>
  Number.isFinite(value) && value >= min && value <= max

export async function GET(request: Request) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const token = authHeader.replace('Bearer ', '')

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  })

  // 1. Get the authenticated user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 2. Fetch ALL ponds belonging to the current user
  const { data: userPonds } = await supabase
    .from('ponds')
    .select('id, code, name, status, area, iot_device_id, species(ph_min, ph_max, do_min, temp_min, temp_max)')
    .eq('user_id', user.id)
    .is('deleted_at', null)

  if (!userPonds || userPonds.length === 0) {
    return NextResponse.json({
      data: [],
      activePonds: []
    })
  }

  const pondIds = userPonds.map(p => p.id)

  const { searchParams } = new URL(request.url)
  const pondIdParam = searchParams.get('pondId')
  const limit = Math.min(Number(searchParams.get('limit') || '100'), 300)

  // 3. Query sensor readings STRICTLY filtered by the user's pond IDs
  let query = supabase
    .from('sensor_readings')
    .select(
      'id, pond_id, device_id, measured_at, ph, dissolved_oxygen, temperature, salinity, battery, signal_rssi, quality_flag'
    )
    .in('pond_id', pondIds)
    .order('measured_at', { ascending: false })
    .limit(limit)

  if (pondIdParam?.trim()) {
    query = query.eq('pond_id', pondIdParam.trim())
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json(
      { error: 'Failed to fetch sensor readings', details: error.message },
      { status: 500 }
    )
  }

  const readings = data ?? []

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

  const pondMap = new Map<string, PondMeta>()
  const pondByCode = new Map<string, PondMeta>()

  for (const pond of userPonds) {
    const meta: PondMeta = {
      id: pond.id,
      code: pond.code ?? null,
      name: pond.name ?? null,
      species: (pond as any).species ?? null,
    }
    pondMap.set(pond.id, meta)
    
    const code = (pond.code ?? '').trim().toUpperCase()
    if (code) {
      pondByCode.set(code, meta)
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

    if (item.quality_flag === 'error') return 'error'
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
    activePonds: userPonds.filter(p => (p as any).status === 'active' || (p as any).status === 'warning') ?? [],
  })
}
