// ============================================
// ALERT REPOSITORY - Data Access Layer (Supabase)
// ============================================

import { supabase } from '@/lib/supabase'
import type { Alert } from '@/models/types'

export const AlertRepository = {
  async findAll(): Promise<Alert[]> {
    const { data, error } = await supabase
      .from('alerts')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data || []).map(this.mapToModel)
  },

  async findByPondId(pondId: string): Promise<Alert[]> {
    const { data, error } = await supabase
      .from('alerts')
      .select('*')
      .eq('pond_id', pondId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data || []).map(this.mapToModel)
  },

  mapToModel(dbAlert: any): Alert {
    return {
      id: dbAlert.id,
      pondId: dbAlert.pond_id,
      pondName: dbAlert.pond_name,
      type: dbAlert.type,
      message: dbAlert.message,
      value: dbAlert.value,
      threshold: {
        min: dbAlert.min_threshold,
        max: dbAlert.max_threshold,
      },
      severity: dbAlert.severity,
      createdAt: new Date(dbAlert.created_at),
    }
  }
}
