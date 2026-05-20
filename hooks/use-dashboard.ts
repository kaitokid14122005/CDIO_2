'use client'

// ============================================
// ViewModel: useDashboard Hook
// Quản lý state và logic cho Dashboard page
// ============================================

import { useEffect, useState, useCallback } from 'react'
import { ApiService } from '@/services/api'
import { supabase } from '@/lib/supabase'
import type { KPISummary, ChartDataPoint, Alert, Harvest } from '@/models/types'

export function useDashboard() {
  const [loading, setLoading] = useState(true)
  const [kpiData, setKpiData] = useState<KPISummary | null>(null)
  const [productionData, setProductionData] = useState<ChartDataPoint[]>([])
  const [feedCostData, setFeedCostData] = useState<ChartDataPoint[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [harvests, setHarvests] = useState<Harvest[]>([])
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    try {
      const [kpi, production, feedCost, alertsData, harvestsData] =
        await Promise.all([
          ApiService.getKPISummary(),
          ApiService.getProductionChartData(),
          ApiService.getFeedCostChartData(),
          ApiService.getAlerts(),
          ApiService.getRecentHarvests(5),
        ])
      setKpiData(kpi)
      setProductionData(production)
      setFeedCostData(feedCost)
      setAlerts(alertsData)
      setHarvests(harvestsData)
    } catch (err) {
      setError('Không thể tải dữ liệu dashboard')
      console.error('Failed to load dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()

    // Real-time subscription: Automatically refresh everything when alerts change
    const channel = supabase
      .channel('dashboard-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alerts' },
        () => {
          console.log('Real-time alert change detected, refreshing dashboard...')
          loadData()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadData])

  return { loading, error, kpiData, productionData, feedCostData, alerts, harvests }
}
