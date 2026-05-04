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
  const [feedDialogOpen, setFeedDialogOpen] = useState(false)
  const [medicineDialogOpen, setMedicineDialogOpen] = useState(false)
  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false)

  // Draft states
  const [draftSpeciesName, setDraftSpeciesName] = useState('')
  const [draftSpeciesPhMin, setDraftSpeciesPhMin] = useState('7.0')
  const [draftSpeciesPhMax, setDraftSpeciesPhMax] = useState('9.0')
  const [draftSpeciesDoMin, setDraftSpeciesDoMin] = useState('3.0')
  const [draftSpeciesTempMin, setDraftSpeciesTempMin] = useState('24')
  const [draftSpeciesTempMax, setDraftSpeciesTempMax] = useState('34')

  const [draftFeedName, setDraftFeedName] = useState('')
  const [draftFeedBrand, setDraftFeedBrand] = useState('')
  const [draftFeedProtein, setDraftFeedProtein] = useState('')
  const [draftFeedPrice, setDraftFeedPrice] = useState('')

  const [draftMedName, setDraftMedName] = useState('')
  const [draftMedType, setDraftMedType] = useState('antibiotic')
  const [draftMedUsage, setDraftMedUsage] = useState('')
  const [draftMedWithdrawal, setDraftMedWithdrawal] = useState('')

  const [draftSupName, setDraftSupName] = useState('')
  const [draftSupType, setDraftSupType] = useState('feed')
  const [draftSupPhone, setDraftSupPhone] = useState('')
  const [draftSupAddress, setDraftSupAddress] = useState('')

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

  const handleCreateSpecies = async () => {
    if (!draftSpeciesName) return
    try {
      const newSpecies = await ApiService.createSpecies(
        draftSpeciesName,
        Number(draftSpeciesPhMin) || 7.0,
        Number(draftSpeciesPhMax) || 9.0,
        Number(draftSpeciesDoMin) || 3.0,
        Number(draftSpeciesTempMin) || 24.0,
        Number(draftSpeciesTempMax) || 34.0
      )
      setSpecies((prev) => [...prev, newSpecies])
      setSpeciesDialogOpen(false)
      setDraftSpeciesName('')
    } catch (err) {
      console.error('Failed to create species:', err)
      alert('Không thể tạo loài nuôi mới. Vui lòng thử lại.')
    }
  }

  const handleCreateFeed = async () => {
    if (!draftFeedName) return
    try {
      const newFeed = await ApiService.createFeedType(
        draftFeedName,
        draftFeedBrand,
        Number(draftFeedProtein) || undefined,
        Number(draftFeedPrice) || undefined
      )
      setFeedTypes((prev) => [...prev, newFeed])
      setFeedDialogOpen(false)
      setDraftFeedName('')
      setDraftFeedBrand('')
      setDraftFeedProtein('')
      setDraftFeedPrice('')
    } catch (err) {
      console.error('Failed to create feed:', err)
      alert('Không thể tạo thức ăn mới. Vui lòng thử lại.')
    }
  }

  const handleCreateMedicine = async () => {
    if (!draftMedName) return
    try {
      const newMed = await ApiService.createMedicine(
        draftMedName,
        draftMedType,
        draftMedUsage,
        Number(draftMedWithdrawal) || undefined
      )
      setMedicines((prev) => [...prev, newMed])
      setMedicineDialogOpen(false)
      setDraftMedName('')
      setDraftMedUsage('')
      setDraftMedWithdrawal('')
    } catch (err) {
      console.error('Failed to create medicine:', err)
      alert('Không thể tạo thuốc mới. Vui lòng thử lại.')
    }
  }

  const handleCreateSupplier = async () => {
    if (!draftSupName) return
    try {
      const newSup = await ApiService.createSupplier(
        draftSupName,
        draftSupType,
        draftSupPhone,
        draftSupAddress
      )
      setSuppliers((prev) => [...prev, newSup])
      setSupplierDialogOpen(false)
      setDraftSupName('')
      setDraftSupPhone('')
      setDraftSupAddress('')
    } catch (err) {
      console.error('Failed to create supplier:', err)
      alert('Không thể tạo nhà cung cấp mới. Vui lòng thử lại.')
    }
  }

  return {
    loading,
    error,
    species,
    feedTypes,
    medicines,
    suppliers,
    speciesDialogOpen, setSpeciesDialogOpen,
    feedDialogOpen, setFeedDialogOpen,
    medicineDialogOpen, setMedicineDialogOpen,
    supplierDialogOpen, setSupplierDialogOpen,

    draftSpeciesName, setDraftSpeciesName,
    draftSpeciesPhMin, setDraftSpeciesPhMin,
    draftSpeciesPhMax, setDraftSpeciesPhMax,
    draftSpeciesDoMin, setDraftSpeciesDoMin,
    draftSpeciesTempMin, setDraftSpeciesTempMin,
    draftSpeciesTempMax, setDraftSpeciesTempMax,

    draftFeedName, setDraftFeedName,
    draftFeedBrand, setDraftFeedBrand,
    draftFeedProtein, setDraftFeedProtein,
    draftFeedPrice, setDraftFeedPrice,

    draftMedName, setDraftMedName,
    draftMedType, setDraftMedType,
    draftMedUsage, setDraftMedUsage,
    draftMedWithdrawal, setDraftMedWithdrawal,

    draftSupName, setDraftSupName,
    draftSupType, setDraftSupType,
    draftSupPhone, setDraftSupPhone,
    draftSupAddress, setDraftSupAddress,

    handleCreateSpecies,
    handleCreateFeed,
    handleCreateMedicine,
    handleCreateSupplier,
    handleExportSpecies,
  }
}
