import { supabase, getCurrentUser } from '@/lib/supabase'
import type { InventoryTransaction } from '@/models/types'

export const InventoryRepository = {
  async findAll(): Promise<InventoryTransaction[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('inventory_transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('transaction_date', { ascending: false })

    if (error) {
      if (error.code === '42P01') {
        // Table doesn't exist yet, return empty
        return []
      }
      throw error
    }

    return (data || []).map(this.mapToModel)
  },

  async create(tx: Omit<InventoryTransaction, 'id' | 'createdAt'>): Promise<InventoryTransaction> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    const { data, error } = await supabase
      .from('inventory_transactions')
      .insert({
        user_id: user.id,
        item_type: tx.itemType,
        item_id: tx.itemId,
        transaction_type: tx.transactionType,
        quantity: tx.quantity,
        unit_price: tx.unitPrice,
        notes: tx.notes,
        transaction_date: tx.transactionDate.toISOString(),
      })
      .select()
      .single()

    if (error) throw error
    return this.mapToModel(data)
  },

  mapToModel(dbRow: any): InventoryTransaction {
    return {
      id: dbRow.id,
      itemType: dbRow.item_type,
      itemId: dbRow.item_id,
      transactionType: dbRow.transaction_type,
      quantity: dbRow.quantity,
      unitPrice: dbRow.unit_price,
      notes: dbRow.notes,
      transactionDate: new Date(dbRow.transaction_date),
      createdAt: new Date(dbRow.created_at),
    }
  }
}
