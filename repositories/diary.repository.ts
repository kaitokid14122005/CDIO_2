// ============================================
// DIARY REPOSITORY - Data Access Layer (Supabase)
// ============================================

import { supabase, getCurrentUser } from '@/lib/supabase'
import type { FeedingLog, WaterParameter, Treatment, MortalityLog } from '@/models/types'

export const DiaryRepository = {
  // Feeding Logs
  async findFeedingLogs(pondId: string, days: number = 7): Promise<FeedingLog[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('feeding_logs')
      .select('*')
      .eq('pond_id', pondId)
      .eq('user_id', user.id)
      .order('logged_at', { ascending: false })
      .limit(days)

    if (error) throw error
    return (data || []).map((dbLog: any) => ({
      id: dbLog.id,
      pondId: dbLog.pond_id,
      feedType: dbLog.feed_type,
      amount: dbLog.amount,
      session: dbLog.session,
      notes: dbLog.notes,
      loggedAt: new Date(dbLog.logged_at),
      createdAt: new Date(dbLog.created_at),
    }))
  },

  async createFeedingLog(log: Omit<FeedingLog, 'id' | 'createdAt'>): Promise<FeedingLog> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    const { data, error } = await supabase
      .from('feeding_logs')
      .insert({
        user_id: user.id,
        pond_id: log.pondId,
        feed_type: log.feedType,
        amount: log.amount,
        session: log.session,
        notes: log.notes,
        logged_at: log.loggedAt,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      pondId: data.pond_id,
      feedType: data.feed_type,
      amount: data.amount,
      session: data.session,
      notes: data.notes,
      loggedAt: new Date(data.logged_at),
      createdAt: new Date(data.created_at),
    }
  },

  async findFeedingLogsByRange(start: Date, end: Date): Promise<FeedingLog[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('feeding_logs')
      .select('*')
      .eq('user_id', user.id)
      .gte('logged_at', start.toISOString())
      .lt('logged_at', end.toISOString())
      .order('logged_at', { ascending: false })

    if (error) throw error
    return (data || []).map((dbLog: any) => ({
      id: dbLog.id,
      pondId: dbLog.pond_id,
      feedType: dbLog.feed_type,
      amount: dbLog.amount,
      session: dbLog.session,
      notes: dbLog.notes,
      loggedAt: new Date(dbLog.logged_at),
      createdAt: new Date(dbLog.created_at),
    }))
  },

  // Water Parameters
  async findWaterParameters(pondId: string, days: number = 7): Promise<WaterParameter[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('water_parameters')
      .select('*')
      .eq('pond_id', pondId)
      .eq('user_id', user.id)
      .order('measured_at', { ascending: false })
      .limit(days)

    if (error) throw error
    return (data || []).map((dbParam: any) => ({
      id: dbParam.id,
      pondId: dbParam.pond_id,
      ph: dbParam.ph,
      dissolvedOxygen: dbParam.dissolved_oxygen,
      temperature: dbParam.temperature,
      salinity: dbParam.salinity,
      measuredAt: new Date(dbParam.measured_at),
      createdAt: new Date(dbParam.created_at),
    }))
  },

  async createWaterParameter(
    param: Omit<WaterParameter, 'id' | 'createdAt'>
  ): Promise<WaterParameter> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    const { data, error } = await supabase
      .from('water_parameters')
      .insert({
        user_id: user.id,
        pond_id: param.pondId,
        ph: param.ph,
        dissolved_oxygen: param.dissolvedOxygen,
        temperature: param.temperature,
        salinity: param.salinity,
        measured_at: param.measuredAt,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      pondId: data.pond_id,
      ph: data.ph,
      dissolvedOxygen: data.dissolved_oxygen,
      temperature: data.temperature,
      salinity: data.salinity,
      measuredAt: new Date(data.measured_at),
      createdAt: new Date(data.created_at),
    }
  },

  // Treatments
  async findAllTreatments(): Promise<Treatment[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('treatments')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date', { ascending: false })

    if (error) throw error
    return (data || []).map((dbT: any) => ({
      id: dbT.id,
      pondId: dbT.pond_id,
      diseaseName: dbT.disease_name,
      medicineName: dbT.medicine_name,
      dosage: dbT.dosage,
      startDate: new Date(dbT.start_date),
      endDate: dbT.end_date ? new Date(dbT.end_date) : undefined,
      notes: dbT.notes,
      createdAt: new Date(dbT.created_at),
    }))
  },

  async findTreatments(pondId: string): Promise<Treatment[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('treatments')
      .select('*')
      .eq('pond_id', pondId)
      .eq('user_id', user.id)
      .order('start_date', { ascending: false })

    if (error) throw error
    return (data || []).map((dbT: any) => ({
      id: dbT.id,
      pondId: dbT.pond_id,
      diseaseName: dbT.disease_name,
      medicineName: dbT.medicine_name,
      dosage: dbT.dosage,
      startDate: new Date(dbT.start_date),
      endDate: dbT.end_date ? new Date(dbT.end_date) : undefined,
      notes: dbT.notes,
      createdAt: new Date(dbT.created_at),
    }))
  },

  async createTreatment(treatment: Omit<Treatment, 'id' | 'createdAt'>): Promise<Treatment> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    const { data, error } = await supabase
      .from('treatments')
      .insert({
        user_id: user.id,
        pond_id: treatment.pondId,
        disease_name: treatment.diseaseName,
        medicine_name: treatment.medicineName,
        dosage: treatment.dosage,
        start_date: treatment.startDate,
        end_date: treatment.endDate,
        notes: treatment.notes,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      pondId: data.pond_id,
      diseaseName: data.disease_name,
      medicineName: data.medicine_name,
      dosage: data.dosage,
      startDate: new Date(data.start_date),
      endDate: data.end_date ? new Date(data.end_date) : undefined,
      notes: data.notes,
      createdAt: new Date(data.created_at),
    }
  },

  // Mortality Logs
  async findMortalityLogs(pondId: string): Promise<MortalityLog[]> {
    const { data: { user } } = await getCurrentUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('mortality_logs')
      .select('*')
      .eq('pond_id', pondId)
      .eq('user_id', user.id)
      .order('logged_at', { ascending: false })

    if (error) throw error
    return (data || []).map((dbM: any) => ({
      id: dbM.id,
      pondId: dbM.pond_id,
      quantity: Number(dbM.quantity || 0),
      cause: dbM.cause ?? undefined,
      loggedAt: new Date(dbM.logged_at),
      createdAt: new Date(dbM.created_at),
    }))
  },

  async createMortalityLog(
    log: Omit<MortalityLog, 'id' | 'createdAt'>
  ): Promise<MortalityLog> {
    const { data: { user } } = await getCurrentUser()
    if (!user) throw new Error('Unauthorized')

    const loggedAtIso =
      log.loggedAt instanceof Date ? log.loggedAt.toISOString() : log.loggedAt

    const { data, error } = await supabase
      .from('mortality_logs')
      .insert({
        user_id: user.id,
        pond_id: log.pondId,
        quantity: Number(log.quantity),
        cause: log.cause?.trim() || null,
        logged_at: loggedAtIso,
      })
      .select('*')
      .single()

    if (error) throw error
    return {
      id: data.id,
      pondId: data.pond_id,
      quantity: Number(data.quantity || 0),
      cause: data.cause ?? undefined,
      loggedAt: new Date(data.logged_at),
      createdAt: new Date(data.created_at),
    }
  },
}
