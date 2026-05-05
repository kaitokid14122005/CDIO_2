'use client'

import { useEffect, useState, useMemo } from 'react'
import { ApiService } from '@/services/api'
import { exportFeedingLogsToExcel, exportWaterParametersToExcel } from '@/services/export'
import { supabase } from '@/lib/supabase'
import type { Pond, FeedingLog, WaterParameter, Treatment } from '@/models/types'

export function useDiary() {
  const [loading, setLoading] = useState(true)
  const [ponds, setPonds] = useState<Pond[]>([])
  const [selectedPondId, setSelectedPondId] = useState<string>('')
  const [feedingLogs, setFeedingLogs] = useState<FeedingLog[]>([])
  const [waterParams, setWaterParams] = useState<WaterParameter[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Dialog states
  const [feedingDialogOpen, setFeedingDialogOpen] = useState(false)
  const [waterDialogOpen, setWaterDialogOpen] = useState(false)
  const [diseaseDialogOpen, setDiseaseDialogOpen] = useState(false)
  const [mortalityDialogOpen, setMortalityDialogOpen] = useState(false)

  // Feeding draft
  const [draftFeedType, setDraftFeedType] = useState('')
  const [draftAmount, setDraftAmount] = useState('')
  const [draftSession, setDraftSession] = useState<'morning' | 'afternoon' | 'evening'>('morning')
  const [draftFeedNotes, setDraftFeedNotes] = useState('')

  // Water draft
  const [draftPh, setDraftPh] = useState('')
  const [draftDo, setDraftDo] = useState('')
  const [draftTemp, setDraftTemp] = useState('')
  const [draftSalinity, setDraftSalinity] = useState('')

  // Disease/treatment draft
  const [draftDiseaseName, setDraftDiseaseName] = useState('')
  const [draftMedicineName, setDraftMedicineName] = useState('')
  const [draftDosage, setDraftDosage] = useState('')
  const [draftStartDate, setDraftStartDate] = useState<Date | undefined>()
  const [draftEndDate, setDraftEndDate] = useState<Date | undefined>()
  const [draftDiseaseNotes, setDraftDiseaseNotes] = useState('')

  // Mortality draft
  const [draftMortalityDate, setDraftMortalityDate] = useState<Date | undefined>()
  const [draftMortalityCount, setDraftMortalityCount] = useState('')
  const [draftMortalityNotes, setDraftMortalityNotes] = useState('')

  useEffect(() => {
    async function loadPonds() {
      try {
        const data = await ApiService.getPonds()
        const active = data.filter((p) => p.status === 'active' || p.status === 'warning')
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

  const currentPond = useMemo(() => ponds.find((p) => p.id === selectedPondId), [ponds, selectedPondId])

  const waterChartData = useMemo(() =>
    waterParams.map((param) => ({
      date: new Date(param.measuredAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
      pH: param.ph,
      DO: param.dissolvedOxygen,
      'Nhiệt độ': param.temperature,
    })),
    [waterParams]
  )

  const reloadPondData = async () => {
    if (!selectedPondId) return
    const [feeding, water, treatment] = await Promise.all([
      ApiService.getFeedingLogs(selectedPondId, 7),
      ApiService.getWaterParameters(selectedPondId, 7),
      ApiService.getTreatments(selectedPondId),
    ])
    setFeedingLogs(feeding)
    setWaterParams(water)
    setTreatments(treatment)
  }

  // ---- Save Feeding Log ----
  const handleSaveFeeding = async () => {
    if (!selectedPondId || !draftFeedType.trim() || !draftAmount) {
      setError('Vui lòng nhập loại thức ăn và khối lượng')
      return
    }
    try {
      setSaving(true)
      setError(null)
      await ApiService.addFeedingLog({
        pondId: selectedPondId,
        feedType: draftFeedType.trim(),
        amount: Number(draftAmount),
        session: draftSession,
        notes: draftFeedNotes,
        loggedAt: new Date(),
      })
      await reloadPondData()
      setFeedingDialogOpen(false)
      setDraftFeedType('')
      setDraftAmount('')
      setDraftSession('morning')
      setDraftFeedNotes('')
    } catch (err) {
      console.error('Failed to save feeding log:', err)
      setError('Không thể lưu nhật ký cho ăn')
    } finally {
      setSaving(false)
    }
  }

  // ---- Save Water Parameter ----
  const handleSaveWater = async () => {
    if (!selectedPondId || !draftPh || !draftDo || !draftTemp) {
      setError('Vui lòng nhập pH, DO và Nhiệt độ')
      return
    }
    try {
      setSaving(true)
      setError(null)
      await ApiService.addWaterParameter({
        pondId: selectedPondId,
        ph: Number(draftPh),
        dissolvedOxygen: Number(draftDo),
        temperature: Number(draftTemp),
        salinity: Number(draftSalinity) || 0,
        measuredAt: new Date(),
      })
      await reloadPondData()
      setWaterDialogOpen(false)
      setDraftPh('')
      setDraftDo('')
      setDraftTemp('')
      setDraftSalinity('')
    } catch (err) {
      console.error('Failed to save water param:', err)
      setError('Không thể lưu thông số nước')
    } finally {
      setSaving(false)
    }
  }

  // ---- Save Treatment ----
  const handleSaveTreatment = async () => {
    if (!selectedPondId || !draftDiseaseName.trim() || !draftMedicineName.trim() || !draftStartDate) {
      setError('Vui lòng nhập tên bệnh, thuốc và ngày bắt đầu')
      return
    }
    try {
      setSaving(true)
      setError(null)
      await ApiService.addTreatment({
        pondId: selectedPondId,
        diseaseName: draftDiseaseName.trim(),
        medicineName: draftMedicineName.trim(),
        dosage: draftDosage,
        startDate: draftStartDate,
        endDate: draftEndDate,
        notes: draftDiseaseNotes,
      })
      await reloadPondData()
      setDiseaseDialogOpen(false)
      setDraftDiseaseName('')
      setDraftMedicineName('')
      setDraftDosage('')
      setDraftStartDate(undefined)
      setDraftEndDate(undefined)
      setDraftDiseaseNotes('')
    } catch (err) {
      console.error('Failed to save treatment:', err)
      setError('Không thể lưu thông tin điều trị')
    } finally {
      setSaving(false)
    }
  }

  // ---- Save Mortality ----
  const handleSaveMortality = async () => {
    if (!selectedPondId || !draftMortalityCount || !draftMortalityDate) {
      setError('Vui lòng nhập ngày và số lượng hao hụt')
      return
    }
    try {
      setSaving(true)
      setError(null)
      const { error: dbError } = await supabase
        .from('mortality_logs')
        .insert({
          pond_id: selectedPondId,
          date: draftMortalityDate.toISOString().split('T')[0],
          count: Number(draftMortalityCount),
          notes: draftMortalityNotes,
        })
      if (dbError) throw dbError
      setMortalityDialogOpen(false)
      setDraftMortalityDate(undefined)
      setDraftMortalityCount('')
      setDraftMortalityNotes('')
    } catch (err) {
      console.error('Failed to save mortality:', err)
      setError('Không thể lưu hao hụt')
    } finally {
      setSaving(false)
    }
  }

  const handleExportFeeding = () => exportFeedingLogsToExcel(feedingLogs)
  const handleExportWater = () => exportWaterParametersToExcel(waterParams, currentPond?.name || 'ao')

  return {
    loading, error, saving,
    ponds, selectedPondId, setSelectedPondId, currentPond,
    feedingLogs, waterParams, treatments, waterChartData,

    feedingDialogOpen, setFeedingDialogOpen,
    draftFeedType, setDraftFeedType,
    draftAmount, setDraftAmount,
    draftSession, setDraftSession,
    draftFeedNotes, setDraftFeedNotes,
    handleSaveFeeding,

    waterDialogOpen, setWaterDialogOpen,
    draftPh, setDraftPh,
    draftDo, setDraftDo,
    draftTemp, setDraftTemp,
    draftSalinity, setDraftSalinity,
    handleSaveWater,

    diseaseDialogOpen, setDiseaseDialogOpen,
    draftDiseaseName, setDraftDiseaseName,
    draftMedicineName, setDraftMedicineName,
    draftDosage, setDraftDosage,
    draftStartDate, setDraftStartDate,
    draftEndDate, setDraftEndDate,
    draftDiseaseNotes, setDraftDiseaseNotes,
    handleSaveTreatment,

    mortalityDialogOpen, setMortalityDialogOpen,
    draftMortalityDate, setDraftMortalityDate,
    draftMortalityCount, setDraftMortalityCount,
    draftMortalityNotes, setDraftMortalityNotes,
    handleSaveMortality,

    handleExportFeeding, handleExportWater,
  }
}
