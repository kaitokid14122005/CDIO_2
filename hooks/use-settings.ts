'use client'

// ============================================
// ViewModel: useSettings Hook
// Quản lý state và logic cho Settings page
// ============================================

import { useEffect, useState } from 'react'
import { ApiService } from '@/services/api'
import { exportToExcel } from '@/services/export'
import type { Species, FeedType, Medicine, Supplier } from '@/models/types'

export function useSettings() {
  const [loading, setLoading] = useState(true)
  const [species, setSpecies] = useState<Species[]>([])
  const [feedTypes, setFeedTypes] = useState<FeedType[]>([])
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [speciesDialogOpen, setSpeciesDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [speciesResult, feedResult, medicineResult, supplierResult] =
          await Promise.allSettled([
            ApiService.getSpecies(),
            ApiService.getFeedTypes(),
            ApiService.getMedicines(),
            ApiService.getSuppliers(),
          ])

        if (speciesResult.status === 'fulfilled') {
          setSpecies(speciesResult.value)
        } else {
          console.error('Failed to load species:', speciesResult.reason)
        }

        if (feedResult.status === 'fulfilled') {
          setFeedTypes(feedResult.value)
        } else {
          console.error('Failed to load feed types:', feedResult.reason)
        }

        if (medicineResult.status === 'fulfilled') {
          setMedicines(medicineResult.value)
        } else {
          console.error('Failed to load medicines:', medicineResult.reason)
        }

        if (supplierResult.status === 'fulfilled') {
          setSuppliers(supplierResult.value)
        } else {
          console.error('Failed to load suppliers:', supplierResult.reason)
        }

        const hasAnyFailure =
          speciesResult.status === 'rejected' ||
          feedResult.status === 'rejected' ||
          medicineResult.status === 'rejected' ||
          supplierResult.status === 'rejected'

        if (hasAnyFailure) {
          setError('Một số dữ liệu cài đặt không tải được. Kiểm tra quyền truy cập Supabase (RLS/policy).')
        } else {
          setError(null)
        }
      } catch (err) {
        setError('Không thể tải dữ liệu cài đặt')
        console.error('Failed to load data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const handleExportSpecies = () => {
    exportToExcel(
      species.map((s) => ({
        'Tên': s.name,
        'Tên khoa học': s.scientificName || '-',
        'pH Min': s.phMin,
        'pH Max': s.phMax,
        'DO Min': s.doMin,
        'Nhiệt độ Min': s.tempMin,
        'Nhiệt độ Max': s.tempMax,
      })),
      'danh-muc-loai-nuoi',
      'Loai nuoi'
    )
  }

  return {
    loading,
    error,
    species,
    feedTypes,
    medicines,
    suppliers,
    speciesDialogOpen,
    setSpeciesDialogOpen,
    handleExportSpecies,
  }
}
