import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function createAuthenticatedClient(request: Request) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader) return null
  const token = authHeader.replace('Bearer ', '').trim()
  if (!token) return null

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    }
  )
}

export async function GET(request: Request) {
  try {
    const supabase = createAuthenticatedClient(request)
    if (!supabase) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: ponds } = await supabase
      .from('ponds')
      .select('id, code, name')
      .eq('user_id', user.id)
      .is('deleted_at', null)

    const pondIds = (ponds ?? []).map((p) => p.id)
    const { data: readings } =
      pondIds.length > 0
        ? await supabase
            .from('sensor_readings')
            .select('*')
            .in('pond_id', pondIds)
            .order('measured_at', { ascending: false })
            .limit(100)
        : { data: [] as any[] }

    const pondMap = new Map(ponds?.map((p) => [p.id, p]))
    const analyzedReadings = readings?.map((r) => ({
      ...r,
      pond_info: pondMap.get(r.pond_id) || 'ORPHANED',
    }))

    return NextResponse.json({
      totalReadings: readings?.length ?? 0,
      pondsInDb: ponds ?? [],
      allReadingsWithPondInfo: analyzedReadings?.slice(0, 50) ?? [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
