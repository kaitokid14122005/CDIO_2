'use client'

// ============================================
// ViewModel: usePonds Hook
// Quản lý state và logic cho Ponds page
// ============================================

import { useEffect, useState, useMemo } from 'react'
import { ApiService } from '@/services/api'
import { exportPondsToExcel } from '@/services/export'
import type { Pond } from '@/models/types'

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
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadPonds() {
      try {
        const data = await ApiService.getPonds()
        setPonds(data)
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

  return {
    loading,
    error,
    ponds,
    filteredPonds,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    handleExport,
  }
}
