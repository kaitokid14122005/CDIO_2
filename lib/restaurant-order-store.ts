import type { SupabaseClient } from '@supabase/supabase-js'
import { supabaseServer } from '@/lib/supabase-server'

export type TransportMode = 'oxygen_tank' | 'ice_chilled'
export type RestaurantOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'delivering'
  | 'completed'
  | 'cancelled'

export interface RestaurantOrderRecord {
  id: string
  order_code: string
  farm_user_id: string | null
  pond_id: string | null
  pond_label?: string | null
  species_name: string
  restaurant_name: string
  contact_name: string
  contact_phone: string
  delivery_address: string
  requested_weight_kg: number
  target_size: number | null
  transport_mode: TransportMode
  needed_at: string
  time_slot: string | null
  notes: string | null
  status: RestaurantOrderStatus
  batch_id: string | null
  batch_code: string | null
  driver_name: string | null
  driver_phone: string | null
  vehicle_plate: string | null
  dispatch_note: string | null
  dispatched_at: string | null
  delivered_at: string | null
  receiver_confirmed_by: string | null
  receiver_condition_note: string | null
  created_at: string
}

export function generateRestaurantOrderCode(): string {
  const now = new Date()
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `RO-${ym}-${rand}`
}

export const RestaurantOrderStore = {
  async listOrders(
    client?: SupabaseClient
  ): Promise<{ orders: RestaurantOrderRecord[] }> {
    const sb = client ?? supabaseServer
    const { data, error } = await sb
      .from('restaurant_orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) throw error
    return { orders: (data as RestaurantOrderRecord[]) ?? [] }
  },

  async findByBatchCode(batchCode: string): Promise<RestaurantOrderRecord | null> {
    const normalized = batchCode.trim().toUpperCase()
    if (!normalized) return null

    const { data, error } = await supabaseServer
      .from('restaurant_orders')
      .select('*')
      .ilike('batch_code', normalized)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    return (data as RestaurantOrderRecord) ?? null
  },

  async createOrder(
    input: Omit<
      RestaurantOrderRecord,
      | 'id'
      | 'order_code'
      | 'status'
      | 'batch_id'
      | 'batch_code'
      | 'driver_name'
      | 'driver_phone'
      | 'vehicle_plate'
      | 'dispatch_note'
      | 'dispatched_at'
      | 'delivered_at'
      | 'receiver_confirmed_by'
      | 'receiver_condition_note'
      | 'created_at'
    >
  ): Promise<RestaurantOrderRecord> {
    const { pond_label: _omitPondLabel, ...rest } = input
    const insertPayload = {
      ...rest,
      order_code: generateRestaurantOrderCode(),
      status: 'pending' as const,
    }

    const { data, error } = await supabaseServer
      .from('restaurant_orders')
      .insert(insertPayload)
      .select('*')
      .single()

    if (error) throw error
    return data as RestaurantOrderRecord
  },

  async updateOrder(
    orderId: string,
    patch: Partial<RestaurantOrderRecord>,
    client?: SupabaseClient
  ): Promise<RestaurantOrderRecord | null> {
    const sb = client ?? supabaseServer
    const { pond_label: _omit, id: _omitId, ...dbPatch } = patch as any

    const { data, error } = await sb
      .from('restaurant_orders')
      .update(dbPatch)
      .eq('id', orderId)
      .select('*')
      .maybeSingle()

    if (error) throw error
    return (data as RestaurantOrderRecord) ?? null
  },
}
