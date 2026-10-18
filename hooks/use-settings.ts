'use client'

// ============================================
// ViewModel: useSettings Hook
// Quản lý state và logic cho Settings page
// ============================================

import { useEffect, useState } from 'react'
import { ApiService } from '@/services/api'
import { exportToExcel } from '@/services/export'
import type { Farm, Species, FeedType, Medicine, Supplier } from '@/models/types'

export function useSettings() {
  const [loading, setLoading] = useState(true)
  const [species, setSpecies] = useState<Species[]>([])
  const [feedTypes, setFeedTypes] = useState<FeedType[]>([])
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [farm, setFarm] = useState<Farm | null>(null)
  const [speciesDialogOpen, setSpeciesDialogOpen] = useState(false)
  const [feedDialogOpen, setFeedDialogOpen] = useState(false)
  const [medicineDialogOpen, setMedicineDialogOpen] = useState(false)
  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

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
  const [draftMedPrice, setDraftMedPrice] = useState('')

  const [draftSupName, setDraftSupName] = useState('')
  const [draftSupType, setDraftSupType] = useState('feed')
  const [draftSupPhone, setDraftSupPhone] = useState('')
  const [draftSupAddress, setDraftSupAddress] = useState('')

  const [draftFarmName, setDraftFarmName] = useState('')
  const [draftFarmAddress, setDraftFarmAddress] = useState('')
  const [draftFarmPhone, setDraftFarmPhone] = useState('')
  const [draftFarmManager, setDraftFarmManager] = useState('')

  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [speciesResult, feedResult, medicineResult, supplierResult, farmResult] =
          await Promise.allSettled([
            ApiService.getSpecies(),
            ApiService.getFeedTypes(),
            ApiService.getMedicines(),
            ApiService.getSuppliers(),
            ApiService.getMyFarm(),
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

        if (farmResult.status === 'fulfilled') {
          const farmData = farmResult.value
          setFarm(farmData)
          if (farmData) {
            setDraftFarmName(farmData.name)
            setDraftFarmAddress(farmData.address)
            setDraftFarmPhone(farmData.phone || '')
            setDraftFarmManager(farmData.manager || '')
          }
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
      if (editingId) {
        // Update logic (we'll implement MasterDataRepository.updateSpecies later if needed)
        // For now, let's just implement the pattern
        const updated = await ApiService.updateSpecies(
          editingId,
          draftSpeciesName,
          Number(draftSpeciesPhMin) || 7.0,
          Number(draftSpeciesPhMax) || 9.0,
          Number(draftSpeciesDoMin) || 3.0,
          Number(draftSpeciesTempMin) || 24.0,
          Number(draftSpeciesTempMax) || 34.0
        )
        setSpecies(prev => prev.map(s => s.id === editingId ? updated : s))
      } else {
        const newSpecies = await ApiService.createSpecies(
          draftSpeciesName,
          Number(draftSpeciesPhMin) || 7.0,
          Number(draftSpeciesPhMax) || 9.0,
          Number(draftSpeciesDoMin) || 3.0,
          Number(draftSpeciesTempMin) || 24.0,
          Number(draftSpeciesTempMax) || 34.0
        )
        setSpecies((prev) => [...prev, newSpecies])
      }
      setSpeciesDialogOpen(false)
      setEditingId(null)
      resetSpeciesDraft()
    } catch (err: any) {
      console.error('Failed to save species:', err)
      alert(`Không thể lưu loài nuôi: ${err.message || 'Lỗi không xác định'}`)
    }
  }

  const resetSpeciesDraft = () => {
    setDraftSpeciesName('')
    setDraftSpeciesPhMin('7.0')
    setDraftSpeciesPhMax('9.0')
    setDraftSpeciesDoMin('3.0')
    setDraftSpeciesTempMin('24')
    setDraftSpeciesTempMax('34')
  }

  const handleEditSpecies = (s: Species) => {
    setEditingId(s.id)
    setDraftSpeciesName(s.name)
    setDraftSpeciesPhMin(s.phMin.toString())
    setDraftSpeciesPhMax(s.phMax.toString())
    setDraftSpeciesDoMin(s.doMin.toString())
    setDraftSpeciesTempMin(s.tempMin.toString())
    setDraftSpeciesTempMax(s.tempMax.toString())
    setSpeciesDialogOpen(true)
  }

  const handleCreateFeed = async () => {
    if (!draftFeedName) return
    try {
      if (editingId) {
        const updated = await ApiService.updateFeedType(
          editingId,
          draftFeedName,
          draftFeedBrand,
          Number(draftFeedProtein) || undefined,
          Number(draftFeedPrice) || undefined
        )
        setFeedTypes(prev => prev.map(f => f.id === editingId ? updated : f))
      } else {
        const newFeed = await ApiService.createFeedType(
          draftFeedName,
          draftFeedBrand,
          Number(draftFeedProtein) || undefined,
          Number(draftFeedPrice) || undefined
        )
        setFeedTypes((prev) => [...prev, newFeed])
      }
      setFeedDialogOpen(false)
      setEditingId(null)
      setDraftFeedName('')
      setDraftFeedBrand('')
      setDraftFeedProtein('')
      setDraftFeedPrice('')
    } catch (err: any) {
      console.error('Failed to save feed:', err)
      alert(`Không thể lưu thức ăn: ${err.message || 'Lỗi không xác định'}`)
    }
  }

  const handleEditFeed = (f: FeedType) => {
    setEditingId(f.id)
    setDraftFeedName(f.name)
    setDraftFeedBrand(f.brand || '')
    setDraftFeedProtein(f.protein?.toString() || '')
    setDraftFeedPrice(f.price?.toString() || '')
    setFeedDialogOpen(true)
  }

  const handleCreateMedicine = async () => {
    if (!draftMedName) return
    try {
      if (editingId) {
        const updated = await ApiService.updateMedicine(
          editingId,
          draftMedName,
          draftMedType,
          draftMedUsage,
          Number(draftMedWithdrawal) || undefined,
          Number(draftMedPrice) || undefined
        )
        setMedicines(prev => prev.map(m => m.id === editingId ? updated : m))
      } else {
        const newMed = await ApiService.createMedicine(
          draftMedName,
          draftMedType,
          draftMedUsage,
          Number(draftMedWithdrawal) || undefined,
          Number(draftMedPrice) || undefined
        )
        setMedicines((prev) => [...prev, newMed])
      }
      setMedicineDialogOpen(false)
      setEditingId(null)
      setDraftMedName('')
      setDraftMedUsage('')
      setDraftMedWithdrawal('')
      setDraftMedPrice('')
    } catch (err: any) {
      console.error('Failed to save medicine:', err)
      alert(`Không thể lưu thuốc: ${err.message || 'Lỗi không xác định'}`)
    }
  }

  const handleEditMedicine = (m: Medicine) => {
    setEditingId(m.id)
    setDraftMedName(m.name)
    setDraftMedType(m.type)
    setDraftMedUsage(m.usage || '')
    setDraftMedWithdrawal(m.withdrawalPeriod?.toString() || '')
    setDraftMedPrice(m.price?.toString() || '')
    setMedicineDialogOpen(true)
  }

  const handleCreateSupplier = async () => {
    if (!draftSupName) return
    try {
      if (editingId) {
        const updated = await ApiService.updateSupplier(
          editingId,
          draftSupName,
          draftSupType,
          draftSupPhone,
          draftSupAddress
        )
        setSuppliers(prev => prev.map(s => s.id === editingId ? updated : s))
      } else {
        const newSup = await ApiService.createSupplier(
          draftSupName,
          draftSupType,
          draftSupPhone,
          draftSupAddress
        )
        setSuppliers((prev) => [...prev, newSup])
      }
      setSupplierDialogOpen(false)
      setEditingId(null)
      setDraftSupName('')
      setDraftSupPhone('')
      setDraftSupAddress('')
    } catch (err) {
      console.error('Failed to create supplier:', err)
      alert('Không thể tạo nhà cung cấp mới. Vui lòng thử lại.')
    }
  }

  const handleUpdateFarm = async () => {
    try {
      const updated = await ApiService.updateMyFarm({
        name: draftFarmName,
        address: draftFarmAddress,
        phone: draftFarmPhone,
        manager: draftFarmManager,
      })
      setFarm(updated)
      alert('Cập nhật thông tin trang trại thành công!')
    } catch (err) {
      console.error('Failed to update farm:', err)
      alert('Không thể cập nhật thông tin trang trại.')
    }
  }

  const handleEditSupplier = (s: Supplier) => {
    setEditingId(s.id)
    setDraftSupName(s.name)
    setDraftSupType(s.type)
    setDraftSupPhone(s.phone || '')
    setDraftSupAddress(s.address || '')
    setSupplierDialogOpen(true)
  }

  const handleDeleteSpecies = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa loài nuôi này?')) return
    try {
      await ApiService.deleteSpecies(id)
      setSpecies(prev => prev.filter(s => s.id !== id))
    } catch (err) {
      console.error('Failed to delete species:', err)
      alert('Không thể xóa. Loài nuôi này có thể đang được sử dụng ở trang khác.')
    }
  }

  const handleDeleteFeed = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa loại thức ăn này?')) return
    try {
      await ApiService.deleteFeedType(id)
      setFeedTypes(prev => prev.filter(f => f.id !== id))
    } catch (err) {
      console.error('Failed to delete feed:', err)
      alert('Không thể xóa. Thức ăn này có thể đang được sử dụng ở trang khác.')
    }
  }

  const handleDeleteMedicine = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa loại thuốc này?')) return
    try {
      await ApiService.deleteMedicine(id)
      setMedicines(prev => prev.filter(m => m.id !== id))
    } catch (err) {
      console.error('Failed to delete medicine:', err)
      alert('Không thể xóa. Thuốc này có thể đang được sử dụng ở trang khác.')
    }
  }

  const handleDeleteSupplier = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa nhà cung cấp này?')) return
    try {
      await ApiService.deleteSupplier(id)
      setSuppliers(prev => prev.filter(s => s.id !== id))
    } catch (err) {
      console.error('Failed to delete supplier:', err)
      alert('Không thể xóa nhà cung cấp.')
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
    draftMedPrice, setDraftMedPrice,

    draftSupName, setDraftSupName,
    draftSupType, setDraftSupType,
    draftSupPhone, setDraftSupPhone,
    draftSupAddress, setDraftSupAddress,

    draftFarmName, setDraftFarmName,
    draftFarmAddress, setDraftFarmAddress,
    draftFarmPhone, setDraftFarmPhone,
    draftFarmManager, setDraftFarmManager,

    handleCreateSpecies,
    handleCreateFeed,
    handleCreateMedicine,
    handleCreateSupplier,
    handleUpdateFarm,
    handleExportSpecies,

    editingId, setEditingId,
    handleEditSpecies, handleEditFeed, handleEditMedicine, handleEditSupplier,
    handleDeleteSpecies, handleDeleteFeed, handleDeleteMedicine, handleDeleteSupplier,
    resetSpeciesDraft,
  }
}
