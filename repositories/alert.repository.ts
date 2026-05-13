// ============================================
// ALERT REPOSITORY - Data Access Layer (Supabase)
// ============================================

import { supabase, getCurrentUser } from '@/lib/supabase'
import type { Alert } from '@/models/types'
import { formatPondLabel } from '@/utils/pond-label'

export const AlertRepository = {
  async findAll(): Promise<Alert[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('alerts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    return this.hydrateAndMap(data || [])
  },

  async findByPondId(pondId: string): Promise<Alert[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('alerts')
      .select('*')
      .eq('pond_id', pondId)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    return this.hydrateAndMap(data || [])
  },

  async hydrateAndMap(dbAlerts: any[]): Promise<Alert[]> {
    const pondIds = [...new Set(dbAlerts.map((item) => item.pond_id).filter(Boolean))]
    const pondMap = new Map<string, { id: string; code: string | null; name: string | null }>()

    if (pondIds.length > 0) {
      const { data: ponds, error } = await supabase
        .from('ponds')
        .select('id, code, name')
        .in('id', pondIds)

      if (error) throw error

      for (const pond of ponds || []) {
        pondMap.set(pond.id, {
          id: pond.id,
          code: pond.code ?? null,
          name: pond.name ?? null,
        })
      }
    }

    return dbAlerts.map((dbAlert) => this.mapToModel(dbAlert, pondMap))
  },

  mapToModel(
    dbAlert: any,
    pondMap?: Map<string, { id: string; code: string | null; name: string | null }>
  ): Alert {
    const pond = pondMap?.get(dbAlert.pond_id)
    const normalizedPondName = pond
      ? formatPondLabel({ pond, pondId: dbAlert.pond_id })
      : (dbAlert.pond_name || `Ao ${dbAlert.pond_id}`)

    return {
      id: dbAlert.id,
      pondId: dbAlert.pond_id,
      pondName: normalizedPondName,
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
