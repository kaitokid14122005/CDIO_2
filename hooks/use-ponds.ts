'use client'

// ============================================
// ViewModel: usePonds Hook
// Quản lý state và logic cho Ponds page
// ============================================

import { useEffect, useState, useMemo } from 'react'
import { toast } from 'sonner'
import { ApiService } from '@/services/api'
import { exportPondsToExcel } from '@/services/export'
import { MasterDataRepository } from '@/repositories/master-data.repository'
import type { Pond, Species } from '@/models/types'

export const STATUS_OPTIONS = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'active', label: 'Đang nuôi' },
  { value: 'warning', label: 'Cảnh báo' },
  { value: 'resting', label: 'Nghỉ' },
  { value: 'cleaning', label: 'Vệ sinh' },
  { value: 'error', label: 'Lỗi' },
]

export function usePonds() {
  const [loading, setLoading] = useState(true)
  const [ponds, setPonds] = useState<Pond[]>([])
  const [species, setSpecies] = useState<Species[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  // Draft state for new pond form
  const [draftCode, setDraftCode] = useState('')
  const [draftName, setDraftName] = useState('')
  const [draftArea, setDraftArea] = useState('')
  const [draftSpeciesId, setDraftSpeciesId] = useState('')
  const [draftCustomSpecies, setDraftCustomSpecies] = useState('')
  const [draftStatus, setDraftStatus] = useState<string>('active')
  const [draftStockingDate, setDraftStockingDate] = useState<Date | undefined>()
  const [draftCultureDate, setDraftCultureDate] = useState<Date | undefined>()
  const [draftStockingQty, setDraftStockingQty] = useState('')
  const [draftIotDeviceId, setDraftIotDeviceId] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingPondId, setDeletingPondId] = useState<string | null>(null)

  // IoT Threshold Config state
  const [configDialogOpen, setConfigDialogOpen] = useState(false)
  const [configPond, setConfigPond] = useState<Pond | null>(null)
  const [cfgPhMin, setCfgPhMin] = useState('')
  const [cfgPhMax, setCfgPhMax] = useState('')
  const [cfgDoMin, setCfgDoMin] = useState('')
  const [cfgDoMax, setCfgDoMax] = useState('')
  const [cfgTempMin, setCfgTempMin] = useState('')
  const [cfgTempMax, setCfgTempMax] = useState('')
  const [cfgSalinityMin, setCfgSalinityMin] = useState('')
  const [cfgSalinityMax, setCfgSalinityMax] = useState('')
  const [savingConfig, setSavingConfig] = useState(false)

  useEffect(() => {
    async function loadPonds() {
      try {
        const [data, speciesData] = await Promise.all([
          ApiService.getPonds(),
          ApiService.getSpecies(),
        ])
        setPonds(data)
        setSpecies(speciesData)
      } catch (err) {
        setError('Không thể tải danh sách ao')
        console.error('Failed to load ponds:', err)
      } finally {
        setLoading(false)
      }
    }
    loadPonds()
  }, [])

  const filteredPonds = useMemo(() => {
    let result = ponds
    if (statusFilter !== 'all') {
      result = result.filter((p) => p.status === statusFilter)
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (p) =>
          p.code.toLowerCase().includes(query) ||
          p.name.toLowerCase().includes(query)
      )
    }
    return result
  }, [ponds, statusFilter, searchQuery])

  const handleExport = () => {
    exportPondsToExcel(filteredPonds)
  }

  const handleCreatePond = async () => {
    const isCustomSpecies = draftSpeciesId === '__custom__'
    if (!draftCode.trim() || !draftName.trim() || !draftArea) {
      setError('Vui lòng nhập đầy đủ Mã ao, Tên ao và Diện tích')
      return
    }
    if (isCustomSpecies && !draftCustomSpecies.trim()) {
      setError('Vui lòng nhập tên loại giống mới')
      return
    }
    if (!isCustomSpecies && !draftSpeciesId) {
      setError('Vui lòng chọn loại giống')
      return
    }
    try {
      setSaving(true)
      setError(null)

      // If custom species: create it first
      let speciesId = draftSpeciesId
      if (isCustomSpecies) {
        const newSpecies = await MasterDataRepository.createSpecies(draftCustomSpecies.trim())
        speciesId = newSpecies.id
        // Add to local list
        setSpecies((prev) => [...prev, newSpecies])
      }
      const created = await ApiService.createPond({
        code: draftCode.trim().toUpperCase(),
        name: draftName.trim(),
        area: Number(draftArea),
        speciesId: speciesId,
        status: draftStatus as any,
        stockingDate: draftStockingDate,
        cultureStartDate: draftCultureDate,
        stockingQuantity: draftStockingQty ? Number(draftStockingQty) : undefined,
        iotDeviceId: draftIotDeviceId.trim() || undefined,
      } as any)
      const latest = await ApiService.getPonds()
      setPonds(latest)
      setDialogOpen(false)
      // Reset form
      setDraftCode('')
      setDraftName('')
      setDraftArea('')
      setDraftSpeciesId('')
      setDraftCustomSpecies('')
      setDraftStatus('active')
      setDraftStockingDate(undefined)
      setDraftCultureDate(undefined)
      setDraftStockingQty('')
      setDraftIotDeviceId('')

      const bound = created.iotDeviceId?.trim()
      toast.success('Đã thêm ao', {
        description: bound
          ? `Thiết bị "${bound}" đã gắn với ao ${created.code}. Gửi ingest với đúng deviceId — hệ thống sẽ lưu chỉ số và sinh cảnh báo như các ao khác (theo loài/ngưỡng ao).`
          : `Trong payload IoT dùng pondId là mã "${created.code}" hoặc UUID ao. Sau khi có dữ liệu, cảnh báo sẽ hiển thị giống ao khác.`,
        duration: 12_000,
      })
    } catch (err: any) {
      console.error('Failed to create pond:', err)
      const msg = String(err?.message ?? '')
      // Parse Supabase error code for friendly message
      if (err?.code === '23505') {
        if (/iot_device_id/i.test(msg)) {
          setError(`Mã thiết bị IoT "${draftIotDeviceId.trim()}" đã được sử dụng ở ao khác. Vui lòng nhập mã thiết bị khác.`)
        } else {
          setError(`Mã ao "${draftCode.toUpperCase()}" đã tồn tại trong hệ thống. Vui lòng chọn mã ao khác.`)
        }
      } else if (err?.code === '23503') {
        setError('Loại giống không hợp lệ. Vui lòng chọn lại.')
      } else if (/iot_device_id/i.test(msg) || err?.code === 'PGRST204') {
        setError(
          'CSDL chưa có cột gắn thiết bị IoT. Mở Supabase SQL Editor và chạy file scripts/sql/ponds_add_iot_device_id.sql, rồi thử lại.'
        )
      } else if (/culture_start_date/i.test(msg)) {
        setError(
          'CSDL chưa có cột Ngày nuôi. Mở Supabase SQL Editor và chạy file scripts/sql/ponds_add_culture_date.sql, rồi thử lại.'
        )
      } else {
        setError('Không thể tạo ao mới. Kiểm tra lại dữ liệu.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDeletePond = async (pond: Pond) => {
    try {
      setDeletingPondId(pond.id)
      setError(null)
      await ApiService.deletePond(pond.id)
      setPonds((current) => current.filter((item) => item.id !== pond.id))
      toast.success(`Đã xóa ${pond.name}`)
      return true
    } catch (err: any) {
      console.error('Failed to delete pond:', err)
      setError(err?.code === '23503'
        ? 'Không thể xóa ao vì đang có dữ liệu liên quan như nhật ký, thu hoạch hoặc chỉ số IoT.'
        : 'Không thể xóa ao. Vui lòng thử lại sau.')
      return false
    } finally {
      setDeletingPondId(null)
    }
  }

  const handleOpenConfig = (pond: Pond) => {
    setConfigPond(pond)
    setCfgPhMin(pond.phMin != null ? String(pond.phMin) : '')
    setCfgPhMax(pond.phMax != null ? String(pond.phMax) : '')
    setCfgDoMin(pond.doMin != null ? String(pond.doMin) : '')
    setCfgDoMax(pond.doMax != null ? String(pond.doMax) : '')
    setCfgTempMin(pond.tempMin != null ? String(pond.tempMin) : '')
    setCfgTempMax(pond.tempMax != null ? String(pond.tempMax) : '')
    setCfgSalinityMin(pond.salinityMin != null ? String(pond.salinityMin) : '')
    setCfgSalinityMax(pond.salinityMax != null ? String(pond.salinityMax) : '')
    setConfigDialogOpen(true)
  }

  const handleSaveConfig = async () => {
    if (!configPond?.id) return
    try {
      setSavingConfig(true)
      setError(null)
      await ApiService.updatePondThresholds(configPond.id, {
        phMin: cfgPhMin !== '' ? Number(cfgPhMin) : null,
        phMax: cfgPhMax !== '' ? Number(cfgPhMax) : null,
        doMin: cfgDoMin !== '' ? Number(cfgDoMin) : null,
        doMax: cfgDoMax !== '' ? Number(cfgDoMax) : null,
        tempMin: cfgTempMin !== '' ? Number(cfgTempMin) : null,
        tempMax: cfgTempMax !== '' ? Number(cfgTempMax) : null,
        salinityMin: cfgSalinityMin !== '' ? Number(cfgSalinityMin) : null,
        salinityMax: cfgSalinityMax !== '' ? Number(cfgSalinityMax) : null,
      })
      const latest = await ApiService.getPonds()
      setPonds(latest)
      setConfigDialogOpen(false)
    } catch (err) {
      console.error('Failed to save thresholds:', err)
      setError('Không thể lưu cấu hình ngưỡng. Thử lại sau.')
    } finally {
      setSavingConfig(false)
    }
  }

  return {
    loading,
    error,
    ponds,
    filteredPonds,
    species,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    handleExport,
    dialogOpen,
    setDialogOpen,
    draftCode, setDraftCode,
    draftName, setDraftName,
    draftArea, setDraftArea,
    draftSpeciesId, setDraftSpeciesId,
    draftCustomSpecies, setDraftCustomSpecies,
    draftStatus, setDraftStatus,
    draftStockingDate, setDraftStockingDate,
    draftCultureDate, setDraftCultureDate,
    draftStockingQty, setDraftStockingQty,
    draftIotDeviceId, setDraftIotDeviceId,
    saving,
    handleCreatePond,
    deletingPondId,
    handleDeletePond,
    // IoT Config
    configDialogOpen, setConfigDialogOpen,
    configPond,
    cfgPhMin, setCfgPhMin,
    cfgPhMax, setCfgPhMax,
    cfgDoMin, setCfgDoMin,
    cfgDoMax, setCfgDoMax,
    cfgTempMin, setCfgTempMin,
    cfgTempMax, setCfgTempMax,
    cfgSalinityMin, setCfgSalinityMin,
    cfgSalinityMax, setCfgSalinityMax,
    savingConfig,
    handleOpenConfig,
    handleSaveConfig,
  }
}
