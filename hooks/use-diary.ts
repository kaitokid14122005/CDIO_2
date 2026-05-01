'use client'

// ============================================
// ViewModel: useDiary Hook
// Quản lý state và logic cho Diary page
// ============================================

import { useEffect, useState, useMemo } from 'react'
import { ApiService } from '@/services/api'
import { exportFeedingLogsToExcel, exportWaterParametersToExcel } from '@/services/export'
import type { Pond, FeedingLog, WaterParameter, Treatment } from '@/models/types'

export function useDiary() {
  const [loading, setLoading] = useState(true)
  const [ponds, setPonds] = useState<Pond[]>([])
  const [selectedPondId, setSelectedPondId] = useState<string>('')
  const [feedingLogs, setFeedingLogs] = useState<FeedingLog[]>([])
  const [waterParams, setWaterParams] = useState<WaterParameter[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [feedingDialogOpen, setFeedingDialogOpen] = useState(false)
  const [waterDialogOpen, setWaterDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load ponds on mount
  useEffect(() => {
    async function loadPonds() {
      try {
        const data = await ApiService.getPonds()
        const active = data.filter(
          (p) => p.status === 'active' || p.status === 'warning'
        )
        setPonds(active)
        if (active.length > 0) setSelectedPondId(active[0].id)
      } catch (err) {
        setError('Không thể tải danh sách ao')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    loadPonds()
  }, [])

  // Load pond-specific data when pond changes
  useEffect(() => {
    if (!selectedPondId) return
    async function loadPondData() {
      try {
        const [feeding, water, treatment] = await Promise.all([
          ApiService.getFeedingLogs(selectedPondId, 7),
          ApiService.getWaterParameters(selectedPondId, 7),
          ApiService.getTreatments(selectedPondId),
        ])
        setFeedingLogs(feeding)
        setWaterParams(water)
        setTreatments(treatment)
      } catch (err) {
        console.error('Failed to load pond data:', err)
      }
    }
    loadPondData()
  }, [selectedPondId])

  const currentPond = useMemo(
    () => ponds.find((p) => p.id === selectedPondId),
    [ponds, selectedPondId]
  )

  // Transform water params for chart
  const waterChartData = useMemo(
    () =>
      waterParams.map((param) => ({
        date: new Date(param.measuredAt).toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
        }),
        pH: param.ph,
        DO: param.dissolvedOxygen,
        'Nhiệt độ': param.temperature,
      })),
    [waterParams]
  )

  const handleExportFeeding = () => exportFeedingLogsToExcel(feedingLogs)
  const handleExportWater = () =>
    exportWaterParametersToExcel(waterParams, currentPond?.name || 'ao')

  return {
    loading,
    error,
    ponds,
    selectedPondId,
    setSelectedPondId,
    currentPond,
    feedingLogs,
    waterParams,
    treatments,
    waterChartData,
    feedingDialogOpen,
    setFeedingDialogOpen,
    waterDialogOpen,
    setWaterDialogOpen,
    handleExportFeeding,
    handleExportWater,
  }
}
