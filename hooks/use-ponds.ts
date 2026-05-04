'use client'

// ============================================
// ViewModel: usePonds Hook
// Quản lý state và logic cho Ponds page
// ============================================

import { useEffect, useState, useMemo } from 'react'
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
  const [draftStockingQty, setDraftStockingQty] = useState('')
  const [saving, setSaving] = useState(false)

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
      await ApiService.createPond({
        farmId: '1',
        code: draftCode.trim().toUpperCase(),
        name: draftName.trim(),
        area: Number(draftArea),
        speciesId: speciesId,
        status: draftStatus as any,
        stockingDate: draftStockingDate,
        stockingQuantity: draftStockingQty ? Number(draftStockingQty) : undefined,
      })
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
      setDraftStockingQty('')
    } catch (err: any) {
      console.error('Failed to create pond:', err)
      // Parse Supabase error code for friendly message
      if (err?.code === '23505') {
        setError(`Mã ao "${draftCode.toUpperCase()}" đã tồn tại trong hệ thống. Vui lòng chọn mã ao khác.`)
      } else if (err?.code === '23503') {
        setError('Loại giống không hợp lệ. Vui lòng chọn lại.')
      } else {
        setError('Không thể tạo ao mới. Kiểm tra lại dữ liệu.')
      }
    } finally {
      setSaving(false)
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
    draftStockingQty, setDraftStockingQty,
    saving,
    handleCreatePond,
  }
}
