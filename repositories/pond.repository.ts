// ============================================
// POND REPOSITORY - Data Access Layer (Supabase)
// ============================================

import { supabase } from '@/lib/supabase'
import type { Pond } from '@/models/types'

export const PondRepository = {
  async findAll(status?: string): Promise<Pond[]> {
    let query = supabase
      .from('ponds')
      .select('*, species(*)')
      .order('created_at', { ascending: false })

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    const { data, error } = await query
    if (error) throw error

    return (data || []).map(this.mapToModel)
  },

  async findById(id: string): Promise<Pond | undefined> {
    const { data, error } = await supabase
      .from('ponds')
      .select('*, species(*)')
      .eq('id', id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') return undefined // Not found
      throw error
    }

    return this.mapToModel(data)
  },

  async findActive(): Promise<Pond[]> {
    const { data, error } = await supabase
      .from('ponds')
      .select('*, species(*)')
      .in('status', ['active', 'warning'])
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data || []).map(this.mapToModel)
  },

  async create(pond: Omit<Pond, 'id' | 'createdAt'>): Promise<Pond> {
    const { data, error } = await supabase
      .from('ponds')
      .insert({
        farm_id: pond.farmId,
        code: pond.code,
        name: pond.name,
        species_id: pond.speciesId,
        status: pond.status,
        area: pond.area,
        stocking_date: pond.stockingDate,
        stocking_quantity: pond.stockingQuantity,
      })
      .select()
      .single()

    if (error) throw error
    return this.mapToModel(data)
  },

  // Helper to map DB snake_case to Model camelCase
  mapToModel(dbPond: any): Pond {
    return {
      id: dbPond.id,
      farmId: dbPond.farm_id,
      code: dbPond.code,
      name: dbPond.name,
      speciesId: dbPond.species_id,
      species: dbPond.species ? {
        id: dbPond.species.id,
        name: dbPond.species.name,
        scientificName: dbPond.species.scientific_name,
        phMin: dbPond.species.ph_min,
        phMax: dbPond.species.ph_max,
        doMin: dbPond.species.do_min,
        tempMin: dbPond.species.temp_min,
        tempMax: dbPond.species.temp_max,
        createdAt: new Date(dbPond.species.created_at),
      } : undefined,
      status: dbPond.status,
      area: dbPond.area,
      stockingDate: dbPond.stocking_date ? new Date(dbPond.stocking_date) : undefined,
      stockingQuantity: dbPond.stocking_quantity,
      createdAt: new Date(dbPond.created_at),
    }
  }
}
