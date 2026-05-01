import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function GET() {
  try {
    // 1. Get all sensor readings
    const { data: readings } = await supabaseServer
      .from('sensor_readings')
      .select('*')
      .order('measured_at', { ascending: false })
    
    // 2. Get all ponds
    const { data: ponds } = await supabaseServer
      .from('ponds')
      .select('id, code, name')

    const pondMap = new Map(ponds?.map(p => [p.id, p]))

    // 3. Analyze readings
    const analyzedReadings = readings?.map(r => ({
      ...r,
      pond_info: pondMap.get(r.pond_id) || 'ORPHANED'
    }))

    // 4. Find the pH 8.7 reading
    const targetReading = readings?.find(r => Math.abs(r.ph - 8.7) < 0.01)

    return NextResponse.json({
      totalReadings: readings?.length,
      targetReadingFound: targetReading,
      pondsInDb: ponds,
      allReadingsWithPondInfo: analyzedReadings?.slice(0, 50)
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message })
  }
}
