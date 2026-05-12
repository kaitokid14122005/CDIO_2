// ============================================
// HARVEST REPOSITORY - Data Access Layer (Supabase)
// ============================================

import { supabase } from '@/lib/supabase'
import type { Harvest, Batch } from '@/models/types'

export const HarvestRepository = {
  async findAll(): Promise<Harvest[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('harvests')
      .select('*, ponds(id, code, name)')
      .eq('user_id', user.id)
      .order('harvest_date', { ascending: false })

    if (error) throw error
    return (data || []).map(this.mapHarvestToModel)
  },

  async findRecent(limit: number = 5): Promise<Harvest[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('harvests')
      .select('*, ponds(id, code, name)')
      .eq('user_id', user.id)
      .order('harvest_date', { ascending: false })
      .limit(limit)

    if (error) throw error
    return (data || []).map(this.mapHarvestToModel)
  },

  async findById(id: string): Promise<Harvest | undefined> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return undefined

    const { data, error } = await supabase
      .from('harvests')
      .select('*, ponds(id, code, name)')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') return undefined
      throw error
    }

    return this.mapHarvestToModel(data)
  },

  async create(harvest: Omit<Harvest, 'id' | 'createdAt'>): Promise<Harvest> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Unauthorized')

    const harvestDate = harvest.harvestDate instanceof Date
      ? harvest.harvestDate.toISOString()
      : harvest.harvestDate

    const { data, error } = await supabase
      .from('harvests')
      .insert({
        user_id: user.id,
        pond_id: harvest.pondId,
        harvest_date: harvestDate,
        total_weight: harvest.totalWeight,
        average_size: harvest.averageSize,
        survival_rate: harvest.survivalRate,
        fcr: harvest.fcr,
        quality_notes: harvest.qualityNotes,
      })
      .select()
      .single()

    if (error) throw error
    return this.mapHarvestToModel(data)
  },

  // Batches
  async findAllBatches(): Promise<Batch[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('batches')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data || []).map(this.mapBatchToModel)
  },

  async findBatchesForKpi(): Promise<Array<{ id: string; qrUrl: string | null; timelineCount: number }>> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('batches')
      .select('id, qr_url, batch_timeline(id)')
      .eq('user_id', user.id)

    if (error) throw error

    return (data || []).map((row: any) => ({
      id: row.id,
      qrUrl: row.qr_url ?? null,
      timelineCount: Array.isArray(row.batch_timeline) ? row.batch_timeline.length : 0,
    }))
  },

  async findBatchByCode(code: string): Promise<Batch | undefined> {
    const { data, error } = await supabase
      .from('batches')
      .select('*')
      .ilike('batch_code', code)
      .single() // Batch code is unique, no user filter needed for public trace

    if (error) {
      if (error.code === 'PGRST116') return undefined
      throw error
    }

    return this.mapBatchToModel(data)
  },

  async createBatch(batch: Omit<Batch, 'id' | 'createdAt'>): Promise<Batch> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Unauthorized')

    const deliveryDate = batch.deliveryDate instanceof Date
      ? batch.deliveryDate.toISOString()
      : batch.deliveryDate

    const { data, error } = await supabase
      .from('batches')
      .insert({
        user_id: user.id,
        harvest_id: batch.harvestId,
        batch_code: batch.batchCode,
        customer_name: batch.customerName,
        delivery_date: deliveryDate,
        qr_url: batch.qrCode,
        unit_price: batch.unitPrice,
      })
      .select()
      .single()

    if (error) {
      console.error('Supabase raw error inside createBatch:', JSON.stringify(error, null, 2))
      throw error
    }
    return this.mapBatchToModel(data)
  },

  mapHarvestToModel(dbH: any): Harvest {
    return {
      id: dbH.id,
      pondId: dbH.pond_id,
      pond: dbH.ponds
        ? {
          id: dbH.ponds.id,
          code: dbH.ponds.code,
          name: dbH.ponds.name,
        } as any
        : undefined,
      harvestDate: new Date(dbH.harvest_date),
      totalWeight: dbH.total_weight,
      averageSize: dbH.average_size,
      survivalRate: dbH.survival_rate,
      fcr: dbH.fcr,
      qualityNotes: dbH.quality_notes,
      createdAt: new Date(dbH.created_at),
    }
  },

  mapBatchToModel(dbB: any): Batch {
    return {
      id: dbB.id,
      harvestId: dbB.harvest_id,
      batchCode: dbB.batch_code,
      customerName: dbB.customer_name,
      deliveryDate: new Date(dbB.delivery_date),
      qrCode: dbB.qr_url ?? dbB.qr_code,
      unitPrice: dbB.unit_price ? Number(dbB.unit_price) : undefined,
      createdAt: new Date(dbB.created_at),
    }
  }
}
