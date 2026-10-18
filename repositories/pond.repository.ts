// ============================================
// POND REPOSITORY - Data Access Layer (Supabase)
// ============================================

import { supabase, getCurrentUser } from '@/lib/supabase'
import type { DeletedPondHistory, Pond, PondStatus } from '@/models/types'
import { computeDaysInCulture } from '@/utils/culture-days'

export const PondRepository = {
  async findAll(status?: string): Promise<Pond[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    let query = supabase
      .from('ponds')
      .select('*, species(*)')
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    const { data, error } = await query
    if (error) throw error

    return (data || []).map(this.mapToModel)
  },

  async findById(id: string): Promise<Pond | undefined> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return undefined

    const { data, error } = await supabase
      .from('ponds')
      .select('*, species(*)')
      .eq('id', id)
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .single()

    if (error) {
      if (error.code === 'PGRST116') return undefined // Not found
      throw error
    }

    return this.mapToModel(data)
  },

  async findActive(): Promise<Pond[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('ponds')
      .select('*, species(*)')
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .in('status', ['active', 'warning'])
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data || []).map(this.mapToModel)
  },

  async create(pond: Omit<Pond, 'id' | 'createdAt'>): Promise<Pond> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    const insertPayload: any = {
      user_id: user.id,
      code: pond.code,
      name: pond.name,
      species_id: pond.speciesId,
      status: pond.status,
      area: pond.area,
      farm_id: user.id, // Using user ID as farm ID
    }
    
    if (pond.stockingDate) insertPayload.stocking_date = pond.stockingDate
    if (pond.cultureStartDate) insertPayload.culture_start_date = pond.cultureStartDate
    if (pond.stockingQuantity) insertPayload.stocking_quantity = pond.stockingQuantity
    const dev = pond.iotDeviceId?.trim()
    insertPayload.iot_device_id = dev ? dev : null

    const { data, error } = await supabase
      .from('ponds')
      .insert(insertPayload)
      .select()
      .single()

    if (error) {
      console.error('[PondRepository.create] Supabase error:', JSON.stringify(error, null, 2))
      throw error
    }
    return this.mapToModel(data)
  },

  async delete(pondId: string): Promise<void> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    const { error } = await supabase.rpc('delete_pond_with_history', {
      p_pond_id: pondId,
    })

    if (error) throw error
  },

  async restore(pondId: string): Promise<void> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    const { error } = await supabase.rpc('restore_pond_from_history', {
      p_pond_id: pondId,
    })

    if (error) throw error
  },

  async findDeletedHistory(): Promise<DeletedPondHistory[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('pond_deletion_history')
      .select('*')
      .eq('user_id', user.id)
      .order('deleted_at', { ascending: false })

    if (error) throw error

    return (data || []).map((item: any) => ({
      id: item.id,
      originalPondId: item.original_pond_id,
      code: item.code,
      name: item.name,
      speciesName: item.species_name,
      status: item.status,
      area: item.area != null ? Number(item.area) : null,
      stockingDate: item.stocking_date ? new Date(item.stocking_date) : null,
      cultureStartDate: item.culture_start_date ? new Date(item.culture_start_date) : null,
      stockingQuantity: item.stocking_quantity != null ? Number(item.stocking_quantity) : null,
      iotDeviceId: item.iot_device_id,
      deletedAt: new Date(item.deleted_at),
      isRestored: Boolean(item.restored_at),
    }))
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
      cultureStartDate: dbPond.culture_start_date ? new Date(dbPond.culture_start_date) : undefined,
      stockingQuantity: dbPond.stocking_quantity,
      daysInCulture: computeDaysInCulture(dbPond.culture_start_date ?? dbPond.stocking_date ?? null),
      createdAt: new Date(dbPond.created_at),
      // Custom thresholds
      phMin: dbPond.ph_min != null ? Number(dbPond.ph_min) : undefined,
      phMax: dbPond.ph_max != null ? Number(dbPond.ph_max) : undefined,
      doMin: dbPond.do_min != null ? Number(dbPond.do_min) : undefined,
      doMax: dbPond.do_max != null ? Number(dbPond.do_max) : undefined,
      tempMin: dbPond.temp_min != null ? Number(dbPond.temp_min) : undefined,
      tempMax: dbPond.temp_max != null ? Number(dbPond.temp_max) : undefined,
      salinityMin: dbPond.salinity_min != null ? Number(dbPond.salinity_min) : undefined,
      salinityMax: dbPond.salinity_max != null ? Number(dbPond.salinity_max) : undefined,
      iotDeviceId: dbPond.iot_device_id ?? undefined,
    }
  },

  async updateThresholds(
    pondId: string,
    thresholds: {
      phMin?: number | null
      phMax?: number | null
      doMin?: number | null
      doMax?: number | null
      tempMin?: number | null
      tempMax?: number | null
      salinityMin?: number | null
      salinityMax?: number | null
    }
  ): Promise<void> {
    const { error } = await supabase
      .from('ponds')
      .update({
        ph_min: thresholds.phMin ?? null,
        ph_max: thresholds.phMax ?? null,
        do_min: thresholds.doMin ?? null,
        do_max: thresholds.doMax ?? null,
        temp_min: thresholds.tempMin ?? null,
        temp_max: thresholds.tempMax ?? null,
        salinity_min: thresholds.salinityMin ?? null,
        salinity_max: thresholds.salinityMax ?? null,
      })
      .eq('id', pondId)

  },

  async updateStatus(pondId: string, status: PondStatus): Promise<void> {
    const { error } = await supabase
      .from('ponds')
      .update({ status })
      .eq('id', pondId)

    if (error) throw error
  }
}
