import { supabase, getCurrentUser } from '@/lib/supabase'
import type { Farm } from '@/models/types'

export const FarmRepository = {
  async findMine(): Promise<Farm | null> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return null

    const { data, error } = await supabase
      .from('farms')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (error) {
      console.error('Error fetching farm:', error)
      return null
    }

    if (!data) return null

    return {
      id: data.id,
      name: data.name,
      address: data.address,
      phone: data.phone,
      manager: data.manager,
      createdAt: new Date(data.created_at),
    }
  },

  async findById(id: string): Promise<Farm | null> {
    const { data, error } = await supabase
      .from('farms')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (error || !data) return null

    return {
      id: data.id,
      name: data.name,
      address: data.address,
      phone: data.phone,
      manager: data.manager,
      createdAt: new Date(data.created_at),
    }
  },

  async updateMine(updates: Partial<Farm>): Promise<Farm> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    // Check if farm exists for this user
    const { data: existing } = await supabase
      .from('farms')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()

    let result
    if (existing) {
      const { data, error } = await supabase
        .from('farms')
        .update({
          name: updates.name,
          address: updates.address,
          phone: updates.phone,
          manager: updates.manager,
        })
        .eq('user_id', user.id)
        .select()
        .single()
      
      if (error) throw error
      result = data
    } else {
      const { data, error } = await supabase
        .from('farms')
        .insert({
          user_id: user.id,
          name: updates.name || 'Trang trại mới',
          address: updates.address || '',
          phone: updates.phone || '',
          manager: updates.manager || '',
        })
        .select()
        .single()
      
      if (error) throw error
      result = data
    }

    return {
      id: result.id,
      name: result.name,
      address: result.address,
      phone: result.phone,
      manager: result.manager,
      createdAt: new Date(result.created_at),
    }
  }
}
