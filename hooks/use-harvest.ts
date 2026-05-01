'use client'

// ============================================
// ViewModel: useHarvest Hook
// Quản lý state và logic cho Harvest page
// ============================================

import { useEffect, useState } from 'react'
import { ApiService } from '@/services/api'
import { exportHarvestsToExcel, exportBatchesToExcel } from '@/services/export'
import type { Harvest, Batch, Pond } from '@/models/types'
import { generateBatchCode, getBatchTraceUrl } from '@/utils/batch'

export function useHarvest() {
  const [loading, setLoading] = useState(true)
  const [harvests, setHarvests] = useState<Harvest[]>([])
  const [batches, setBatches] = useState<Batch[]>([])
  const [ponds, setPonds] = useState<Pond[]>([])
  const [harvestDialogOpen, setHarvestDialogOpen] = useState(false)
  const [batchDialogOpen, setBatchDialogOpen] = useState(false)
  const [qrDialogOpen, setQrDialogOpen] = useState(false)
  const [selectedHarvest, setSelectedHarvest] = useState<Harvest | null>(null)
  const [newBatch, setNewBatch] = useState<Batch | null>(null)
  const [draftCustomerName, setDraftCustomerName] = useState('')
  const [draftDeliveryDate, setDraftDeliveryDate] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [harvestsData, batchesData, pondsData] = await Promise.all([
          ApiService.getHarvests(),
          ApiService.getBatches(),
          ApiService.getPonds('active'),
        ])
        setHarvests(harvestsData)
        setBatches(batchesData)
        setPonds(pondsData)
      } catch (err) {
        setError('Không thể tải dữ liệu thu hoạch')
        console.error('Failed to load data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const handleOpenBatchDialog = (harvest: Harvest) => {
    setSelectedHarvest(harvest)
    setDraftCustomerName('')
    setDraftDeliveryDate('')
    setBatchDialogOpen(true)
  }

  const handleCreateBatch = async () => {
    if (!selectedHarvest?.id) return

    try {
      setError(null)
      const batchCode = generateBatchCode()
      const deliveryDate = draftDeliveryDate ? new Date(draftDeliveryDate) : new Date()

      const created = await ApiService.createBatch({
        harvestId: selectedHarvest.id,
        batchCode,
        customerName: draftCustomerName.trim() || 'Khách hàng',
        deliveryDate,
        qrCode: getBatchTraceUrl(batchCode),
      } as any)

      const latestBatches = await ApiService.getBatches()
      setBatches(latestBatches)

      setNewBatch(created)
      setBatchDialogOpen(false)
      setQrDialogOpen(true)
    } catch (err) {
      console.error('Failed to create batch:', err)
      setError('Không thể tạo lô hàng. Kiểm tra quyền Supabase (RLS/policy) và dữ liệu nhập.')
    }
  }

  const handleExportHarvests = () => exportHarvestsToExcel(harvests)
  const handleExportBatches = () => exportBatchesToExcel(batches)

  return {
    loading,
    error,
    harvests,
    batches,
    ponds,
    selectedHarvest,
    newBatch,
    draftCustomerName,
    setDraftCustomerName,
    draftDeliveryDate,
    setDraftDeliveryDate,
    harvestDialogOpen,
    setHarvestDialogOpen,
    batchDialogOpen,
    setBatchDialogOpen,
    qrDialogOpen,
    setQrDialogOpen,
    handleOpenBatchDialog,
    handleCreateBatch,
    handleExportHarvests,
    handleExportBatches,
  }
}
