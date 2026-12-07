import { NextResponse } from 'next/server'
import { differenceInCalendarDays } from 'date-fns'
import { supabaseServer } from '@/lib/supabase-server'

export async function GET() {
  try {
    const [pondsRes, farmsRes, speciesRes] = await Promise.all([
      supabaseServer
        .from('ponds')
        .select(`
          id,
          user_id,
          farm_id,
          code,
          name,
          area,
          status,
          stocking_date,
          culture_start_date,
          species(
            id,
            name,
            scientific_name,
            ph_min,
            ph_max,
            do_min,
            temp_min,
            temp_max
          )
        `)
        .is('deleted_at', null)
        .in('status', ['active', 'warning'])
        .order('created_at', { ascending: false }),
      supabaseServer
        .from('farms')
        .select('id, user_id, name, address, phone, manager'),
      supabaseServer
        .from('species')
        .select('id, name, scientific_name')
        .order('name', { ascending: true }),
    ])

    const ponds = pondsRes.data ?? []
    const farms = farmsRes.data ?? []
    const pondIds = ponds.map((p: any) => p.id)

    const latestIotByPond = new Map<
      string,
      { ph: number; do: number; temperature: number; salinity: number; measured_at: string }
    >()

    if (pondIds.length > 0) {
      const { data: readings } = await supabaseServer
        .from('sensor_readings')
        .select('pond_id, ph, dissolved_oxygen, temperature, salinity, measured_at, quality_flag')
        .in('pond_id', pondIds)
        .neq('quality_flag', 'error')
        .order('measured_at', { ascending: false })
        .limit(150)

      for (const r of readings ?? []) {
        if (r.pond_id && !latestIotByPond.has(r.pond_id)) {
          latestIotByPond.set(r.pond_id, {
            ph: Number(r.ph),
            do: Number(r.dissolved_oxygen),
            temperature: Number(r.temperature),
            salinity: Number(r.salinity),
            measured_at: r.measured_at,
          })
        }
      }
    }

    const today = new Date()
    const supplyPonds = ponds.map((p: any) => {
      const farm =
        farms.find((f: any) => f.id === p.farm_id) ??
        farms.find((f: any) => f.user_id === p.user_id) ??
        farms[0] ??
        null

      const startRaw = p.culture_start_date || p.stocking_date
      let cultureDays: number | null = null
      if (startRaw) {
        const d = new Date(startRaw)
        if (!Number.isNaN(d.getTime())) {
          const diff = differenceInCalendarDays(today, d)
          if (diff >= 0) cultureDays = diff + 1
        }
      }

      return {
        id: p.id,
        farm_user_id: p.user_id ?? null,
        code: p.code,
        name: p.name,
        area_m2: p.area != null ? Number(p.area) : null,
        species_name: p.species?.name || 'Thủy sản thương phẩm',
        scientific_name: p.species?.scientific_name || null,
        culture_days: cultureDays,
        farm: farm
          ? {
              name: farm.name,
              address: farm.address,
              phone: farm.phone,
              manager: farm.manager,
            }
          : null,
        latest_iot: latestIotByPond.get(p.id) ?? null,
      }
    })

    const uniqueSpecies = Array.from(
      new Set([
        ...supplyPonds.map((p) => p.species_name),
        ...(speciesRes.data ?? []).map((s: any) => String(s.name || '').trim()),
      ].filter(Boolean))
    )

    return NextResponse.json({
      ponds: supplyPonds,
      species: uniqueSpecies,
      defaultFarm: farms[0]
        ? {
            user_id: farms[0].user_id ?? null,
            name: farms[0].name,
            address: farms[0].address,
            phone: farms[0].phone,
            manager: farms[0].manager,
          }
        : null,
    })
  } catch (err: any) {
    console.error('[GET /api/restaurants/catalog] Error:', err)
    return NextResponse.json(
      { error: 'Không thể tải danh mục ao cung ứng' },
      { status: 500 }
    )
  }
}
