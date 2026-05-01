// ============================================
// MASTER DATA REPOSITORY - Data Access Layer (Supabase)
// Species, Supplier, FeedType, Medicine
// ============================================

import { supabase } from '@/lib/supabase'
import type { Species, Supplier, FeedType, Medicine } from '@/models/types'
import {
  mockSuppliers,
  mockFeedTypes,
  mockMedicines,
} from '@/repositories/data/mock-data'

export const MasterDataRepository = {
  async findAllSpecies(): Promise<Species[]> {
    const { data, error } = await supabase
      .from('species')
      .select('*')
      .order('name')

    if (error) throw error
    return (data || []).map((dbSpecies: any) => ({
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
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name')

    if (error) {
      // Fallback để app vẫn chạy khi project chưa tạo bảng master data này.
      if (error.code === 'PGRST205') return mockSuppliers
      throw error
    }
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
    const { data, error } = await supabase
      .from('feed_types')
      .select('*')
      .order('name')

    if (error) {
      // Fallback để app vẫn chạy khi project chưa tạo bảng master data này.
      if (error.code === 'PGRST205') return mockFeedTypes
      throw error
    }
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
    const { data, error } = await supabase
      .from('medicines')
      .select('*')
      .order('name')

    if (error) {
      // Fallback để app vẫn chạy khi project chưa tạo bảng master data này.
      if (error.code === 'PGRST205') return mockMedicines
      throw error
    }
    return (data || []).map((dbMed: any) => ({
      id: dbMed.id,
      name: dbMed.name,
      type: dbMed.type,
      usage: dbMed.usage,
      withdrawalPeriod: dbMed.withdrawal_period,
      createdAt: new Date(dbMed.created_at),
    }))
  },
}
