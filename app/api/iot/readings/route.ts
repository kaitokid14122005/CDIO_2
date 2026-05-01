import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const pondId = searchParams.get('pondId')
  const limit = Math.min(Number(searchParams.get('limit') || '100'), 300)

  let query = supabaseServer
    .from('sensor_readings')
    .select(
      'id, pond_id, measured_at, ph, dissolved_oxygen, temperature, salinity, quality_flag'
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

  let pondMap = new Map<string, { id: string; code: string | null; name: string | null }>()
  if (pondIds.length > 0) {
    const { data: ponds } = await supabaseServer
      .from('ponds')
      .select('id, code, name')
      .in('id', pondIds)

    for (const pond of ponds ?? []) {
      pondMap.set(pond.id, { id: pond.id, code: pond.code ?? null, name: pond.name ?? null })
    }
  }

  return NextResponse.json({
    data: readings.map((item) => ({
      ...item,
      pond: pondMap.get(item.pond_id) ?? null,
    })),
  })
}
