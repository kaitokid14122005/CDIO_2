import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST() {
  try {
    // 1. Get all ponds
    const { data: allPonds, error: fetchError } = await supabaseServer
      .from('ponds')
      .select('*')
      .order('created_at', { ascending: true })

    if (fetchError) throw fetchError

    // 2. Identify the ones to keep vs delete
    // We want exactly 4 ponds: A01, A02, A03, A04
    const TARGET_CODES = ['A01', 'A02', 'A03', 'A04']
    const pondsToKeep: any[] = []
    const pondsToDelete: any[] = []
    
    // First, try to find existing ponds that match the target codes
    const usedCodes = new Set<string>()
    
    for (const pond of allPonds) {
      if (TARGET_CODES.includes(pond.code) && !usedCodes.has(pond.code)) {
        pondsToKeep.push(pond)
        usedCodes.add(pond.code)
      } else {
        pondsToDelete.push(pond)
      }
    }

    // If we have less than 4 ponds to keep, promote some from pondsToDelete
    while (pondsToKeep.length < 4 && pondsToDelete.length > 0) {
      const pond = pondsToDelete.shift()
      const nextMissingCode = TARGET_CODES.find(code => !usedCodes.has(code))
      if (nextMissingCode && pond) {
        // We will update this pond to the missing code
        pond._targetCode = nextMissingCode
        pondsToKeep.push(pond)
        usedCodes.add(nextMissingCode)
      }
    }

    // 3. Delete extra ponds (and their related data first to avoid FK errors)
    for (const pond of pondsToDelete) {
      // Delete related records
      await supabaseServer.from('sensor_readings').delete().eq('pond_id', pond.id)
      await supabaseServer.from('alerts').delete().eq('pond_id', pond.id)
      await supabaseServer.from('harvests').delete().eq('pond_id', pond.id)
      // Delete the pond itself
      await supabaseServer.from('ponds').delete().eq('id', pond.id)
    }

    // 4. Update the kept ponds to ensure they are active and have the correct code
    for (const pond of pondsToKeep) {
      const targetCode = pond._targetCode || pond.code
      await supabaseServer.from('ponds').update({
        code: targetCode,
        name: `Ao ${targetCode}`,
        status: 'active',
        area: pond.area || 5000,
        stocking_quantity: pond.stocking_quantity || 100000,
        stocking_date: pond.stocking_date || new Date().toISOString()
      }).eq('id', pond.id)
    }

    // 5. If we still don't have 4 ponds (database had fewer than 4), we should create new ones
    let farmId = allPonds.length > 0 ? allPonds[0].farm_id : null
    let speciesId = allPonds.length > 0 ? allPonds[0].species_id : null
    
    // If farmId is missing, let's fetch any farm
    if (!farmId) {
      const { data: farm } = await supabaseServer.from('farms').select('id').limit(1).single()
      farmId = farm?.id
    }
    
    if (!speciesId) {
      const { data: species } = await supabaseServer.from('species').select('id').limit(1).single()
      speciesId = species?.id
    }

    if (farmId && speciesId) {
      for (const code of TARGET_CODES) {
        if (!usedCodes.has(code)) {
          await supabaseServer.from('ponds').insert({
            farm_id: farmId,
            code: code,
            name: `Ao ${code}`,
            species_id: speciesId,
            status: 'active',
            area: 5000,
            stocking_quantity: 100000,
            stocking_date: new Date().toISOString()
          })
          usedCodes.add(code)
        }
      }
    }

    // 6. Cleanup duplicate alerts just to be safe
    await fetch(new URL('/api/alerts/cleanup', 'http://localhost:3000').toString(), { method: 'POST' }).catch(() => {})

    return NextResponse.json({ 
      success: true, 
      message: 'Database standardized to exactly 4 active ponds: A01, A02, A03, A04',
      kept: pondsToKeep.map(p => p.code),
      deleted: pondsToDelete.length
    })

  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to standardize ponds', details: err.message }, { status: 500 })
  }
}
