// ============================================
// MASTER DATA REPOSITORY - Data Access Layer (Supabase)
// Species, Supplier, FeedType, Medicine
// ============================================

import { supabase, getCurrentUser } from '@/lib/supabase'
import type { Species, Supplier, FeedType, Medicine } from '@/models/types'

export const MasterDataRepository = {
  async findAllSpecies(): Promise<Species[]> {
    const { data: { user } } = await getCurrentUser()
    
    let query = supabase.from('species').select('*')
    if (user) {
      query = query.or(`user_id.is.null,user_id.eq.${user.id}`)
    } else {
      query = query.is('user_id', null)
    }

    const { data, error } = await query.order('name')
    if (error) throw error

    // Deduplicate by name (keep first occurrence)
    const seen = new Set<string>()
    return (data || [])
      .map((dbSpecies: any) => ({
        id: dbSpecies.id,
        name: dbSpecies.name,
        scientificName: dbSpecies.scientific_name,
        phMin: dbSpecies.ph_min,
        phMax: dbSpecies.ph_max,
        doMin: dbSpecies.do_min,
        tempMin: dbSpecies.temp_min,
        tempMax: dbSpecies.temp_max,
        createdAt: new Date(dbSpecies.created_at),
      }))
      .filter((s) => {
        const key = s.name.toLowerCase().trim()
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
  },

  async createSpecies(
    name: string,
    phMin: number = 7.0,
    phMax: number = 9.0,
    doMin: number = 3.0,
    tempMin: number = 24.0,
    tempMax: number = 34.0
  ): Promise<Species> {
    const { data: { user } } = await getCurrentUser()

    const { data, error } = await supabase
      .from('species')
      .insert({
        user_id: user?.id || null,
        name: name.trim(),
        ph_min: phMin,
        ph_max: phMax,
        do_min: doMin,
        temp_min: tempMin,
        temp_max: tempMax,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      scientificName: data.scientific_name,
      phMin: data.ph_min,
      phMax: data.ph_max,
      doMin: data.do_min,
      tempMin: data.temp_min,
      tempMax: data.temp_max,
      createdAt: new Date(data.created_at),
    }
  },

  async updateSpecies(
    id: string,
    name: string,
    phMin: number,
    phMax: number,
    doMin: number,
    tempMin: number,
    tempMax: number
  ): Promise<Species> {
    const { data, error } = await supabase
      .from('species')
      .update({
        name: name.trim(),
        ph_min: phMin,
        ph_max: phMax,
        do_min: doMin,
        temp_min: tempMin,
        temp_max: tempMax,
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      scientificName: data.scientific_name,
      phMin: data.ph_min,
      phMax: data.ph_max,
      doMin: data.do_min,
      tempMin: data.temp_min,
      tempMax: data.temp_max,
      createdAt: new Date(data.created_at),
    }
  },

  async deleteSpecies(id: string): Promise<void> {
    const { error } = await supabase
      .from('species')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  async findSpeciesById(id: string): Promise<Species | undefined> {
    const { data, error } = await supabase
      .from('species')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') return undefined
      throw error
    }

    return {
      id: data.id,
      name: data.name,
      scientificName: data.scientific_name,
      phMin: data.ph_min,
      phMax: data.ph_max,
      doMin: data.do_min,
      tempMin: data.temp_min,
      tempMax: data.temp_max,
      createdAt: new Date(data.created_at),
    }
  },

  async findAllSuppliers(): Promise<Supplier[]> {
    const { data: { user } } = await getCurrentUser()
    
    let query = supabase.from('suppliers').select('*')
    if (user) {
      query = query.or(`user_id.is.null,user_id.eq.${user.id}`)
    } else {
      query = query.is('user_id', null)
    }

    const { data, error } = await query.order('name')
    if (error) throw error

    return (data || []).map((dbSupplier: any) => ({
      id: dbSupplier.id,
      name: dbSupplier.name,
      type: dbSupplier.type,
      phone: dbSupplier.phone,
      address: dbSupplier.address,
      createdAt: new Date(dbSupplier.created_at),
    }))
  },

  async findAllFeedTypes(): Promise<FeedType[]> {
    const { data: { user } } = await getCurrentUser()
    
    let query = supabase.from('feed_types').select('*')
    if (user) {
      query = query.or(`user_id.is.null,user_id.eq.${user.id}`)
    } else {
      query = query.is('user_id', null)
    }

    const { data, error } = await query.order('name')
    if (error) throw error

    return (data || []).map((dbFeed: any) => ({
      id: dbFeed.id,
      name: dbFeed.name,
      brand: dbFeed.brand,
      protein: dbFeed.protein,
      price: dbFeed.price,
      createdAt: new Date(dbFeed.created_at),
    }))
  },

  async findAllMedicines(): Promise<Medicine[]> {
    const { data: { user } } = await getCurrentUser()
    
    let query = supabase.from('medicines').select('*')
    if (user) {
      query = query.or(`user_id.is.null,user_id.eq.${user.id}`)
    } else {
      query = query.is('user_id', null)
    }

    const { data, error } = await query.order('name')
    if (error) throw error

    return (data || []).map((dbMed: any) => ({
      id: dbMed.id,
      name: dbMed.name,
      type: dbMed.type,
      usage: dbMed.usage,
      withdrawalPeriod: dbMed.withdrawal_period,
      price: dbMed.price,
      createdAt: new Date(dbMed.created_at),
    }))
  },

  async createSupplier(name: string, type: string, phone?: string, address?: string): Promise<Supplier> {
    const { data: { user } } = await getCurrentUser()

    const { data, error } = await supabase
      .from('suppliers')
      .insert({
        user_id: user?.id || null,
        name: name.trim(),
        type: type.trim(),
        phone: phone?.trim() || null,
        address: address?.trim() || null,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      type: data.type,
      phone: data.phone,
      address: data.address,
      createdAt: new Date(data.created_at),
    }
  },

  async updateSupplier(id: string, name: string, type: string, phone?: string, address?: string): Promise<Supplier> {
    const { data, error } = await supabase
      .from('suppliers')
      .update({
        name: name.trim(),
        type: type.trim(),
        phone: phone?.trim() || null,
        address: address?.trim() || null,
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      type: data.type,
      phone: data.phone,
      address: data.address,
      createdAt: new Date(data.created_at),
    }
  },

  async createFeedType(name: string, brand?: string, protein?: number, price?: number): Promise<FeedType> {
    const { data: { user } } = await getCurrentUser()

    const { data, error } = await supabase
      .from('feed_types')
      .insert({
        user_id: user?.id || null,
        name: name.trim(),
        brand: brand?.trim() || null,
        protein: protein || null,
        price: price || null,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      brand: data.brand,
      protein: data.protein,
      price: data.price,
      createdAt: new Date(data.created_at),
    }
  },

  async updateFeedType(id: string, name: string, brand?: string, protein?: number, price?: number): Promise<FeedType> {
    const { data, error } = await supabase
      .from('feed_types')
      .update({
        name: name.trim(),
        brand: brand?.trim() || null,
        protein: protein || null,
        price: price || null,
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      brand: data.brand,
      protein: data.protein,
      price: data.price,
      createdAt: new Date(data.created_at),
    }
  },

  async deleteFeedType(id: string): Promise<void> {
    const { error } = await supabase
      .from('feed_types')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  async createMedicine(name: string, type: string, usage?: string, withdrawalPeriod?: number, price?: number): Promise<Medicine> {
    const { data: { user } } = await getCurrentUser()

    const { data, error } = await supabase
      .from('medicines')
      .insert({
        user_id: user?.id || null,
        name: name.trim(),
        type: type.trim(),
        usage: usage?.trim() || null,
        withdrawal_period: withdrawalPeriod || null,
        price: price || null,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      type: data.type,
      usage: data.usage,
      withdrawalPeriod: data.withdrawal_period,
      price: data.price,
      createdAt: new Date(data.created_at),
    }
  },

  async updateMedicine(id: string, name: string, type: string, usage?: string, withdrawalPeriod?: number, price?: number): Promise<Medicine> {
    const { data, error } = await supabase
      .from('medicines')
      .update({
        name: name.trim(),
        type: type.trim(),
        usage: usage?.trim() || null,
        withdrawal_period: withdrawalPeriod || null,
        price: price || null,
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      type: data.type,
      usage: data.usage,
      withdrawalPeriod: data.withdrawal_period,
      price: data.price,
      createdAt: new Date(data.created_at),
    }
  },

  async deleteMedicine(id: string): Promise<void> {
    const { error } = await supabase
      .from('medicines')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  async deleteSupplier(id: string): Promise<void> {
    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id)

    if (error) throw error
  },
}
