'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'

export type SensorReading = {
  id: string
  pond_id: string
  device_id?: string | null
  pond?: {
    id: string
    code: string | null
    name: string | null
  } | null
  measured_at: string
  ph: number
  dissolved_oxygen: number
  temperature: number
  salinity: number
  battery?: number | null
  signal_rssi?: number | null
  quality_flag: 'good' | 'suspect' | 'error'
}

const REFETCH_MS = 15_000

export function useIotDashboard() {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [readings, setReadings] = useState<SensorReading[]>([])
  const [activePonds, setActivePonds] = useState<any[]>([])
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)

  const fetchReadings = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true)
      setError(null)
      
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      const headers: Record<string, string> = {}
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch('/api/iot/readings?limit=120', {
        cache: 'no-store',
        headers
      })
      const payload = await response.json()

      if (!response.ok) {
        throw new Error(payload?.error || 'Không tải được dữ liệu cảm biến')
      }

      setReadings(payload.data ?? [])
      setActivePonds(payload.activePonds ?? [])
      setLastUpdatedAt(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định')
    } finally {
      if (isManualRefresh) setRefreshing(false)
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchReadings(false)
    const timer = window.setInterval(() => fetchReadings(false), REFETCH_MS)
    return () => window.clearInterval(timer)
  }, [fetchReadings])

  const latest = readings[0] ?? null
  const latestByPond = useMemo(() => {
    const seenStation = new Set<string>()
    const seenPond = new Set<string>()
    const perStation: SensorReading[] = []

    for (const item of readings) {
      const pondKey =
        item.pond?.id?.trim() || item.pond?.code?.trim() || item.pond_id?.trim()
      if (!pondKey) continue
      const stationKey = `${pondKey}::${(item.device_id ?? 'default').trim()}`
      if (seenStation.has(stationKey)) continue
      seenStation.add(stationKey)
      seenPond.add(pondKey)
      if (item.pond?.code) seenPond.add(item.pond.code.trim())
      perStation.push(item)
    }

    for (const p of activePonds) {
      if (!seenPond.has(p.id) && !seenPond.has(p.code)) {
        seenPond.add(p.id)
        perStation.push({
          id: `placeholder-${p.id}`,
          pond_id: p.id,
          pond: { id: p.id, code: p.code, name: p.name },
          measured_at: '',
          ph: NaN,
          dissolved_oxygen: NaN,
          temperature: NaN,
          salinity: NaN,
          quality_flag: 'good',
        } as any)
      }
    }

    return perStation
  }, [readings, activePonds])

  const distinctPondCount = useMemo(() => {
    const set = new Set<string>()
    for (const item of latestByPond) {
      const k = item.pond?.id?.trim() || item.pond_id?.trim()
      if (k) set.add(k)
    }
    return set.size
  }, [latestByPond])

  const stats = useMemo(
    () => ({
      latest,
      points: latestByPond.length,
      warnings: latestByPond.filter((item) => item.quality_flag !== 'good').length,
      ponds: distinctPondCount,
    }),
    [latest, latestByPond, distinctPondCount]
  )

  return {
    loading,
    error,
    readings,
    activePonds,
    latestByPond,
    stats,
    refreshing,
    lastUpdatedAt,
    refresh: () => fetchReadings(true),
  }
}
