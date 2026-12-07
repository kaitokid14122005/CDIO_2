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
  const [draftDeliveryDate, setDraftDeliveryDate] = useState<Date | undefined>(new Date())
  const [draftUnitPrice, setDraftUnitPrice] = useState<string>('120000')
  
  // Harvest Draft State
  const [draftPondId, setDraftPondId] = useState('')
  const [draftHarvestDate, setDraftHarvestDate] = useState<Date | undefined>(new Date())
  const [draftWeight, setDraftWeight] = useState<string>('')
  const [draftSize, setDraftSize] = useState<string>('')
  const [draftSurvivalRate, setDraftSurvivalRate] = useState<string>('85')
  const [draftFcr, setDraftFcr] = useState<string>('1.20')
  const [draftQuality, setDraftQuality] = useState<string>('')
  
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
    setDraftDeliveryDate(new Date())
    setDraftUnitPrice('120000')
    setBatchDialogOpen(true)
  }

  const handleOpenQrForBatch = (batch: Batch) => {
    setNewBatch(batch)
    const linkedHarvest = harvests.find((h) => h.id === batch.harvestId) ?? null
    setSelectedHarvest(linkedHarvest)
    setQrDialogOpen(true)
  }

  const handleCreateBatch = async () => {
    if (!selectedHarvest?.id) return

    try {
      setError(null)
      const batchCode = generateBatchCode()
      const deliveryDate = draftDeliveryDate || new Date()

      const created = await ApiService.createBatch({
        harvestId: selectedHarvest.id,
        batchCode,
        customerName: draftCustomerName.trim() || 'Khách hàng',
        deliveryDate,
        qrCode: getBatchTraceUrl(batchCode),
        unitPrice: Number(draftUnitPrice) || 120000,
      } as any)

      const latestBatches = await ApiService.getBatches()
      setBatches(latestBatches)

      setNewBatch(created)
      setBatchDialogOpen(false)
      setQrDialogOpen(true)
    } catch (err: any) {
      console.error('Failed to create batch (JSON):', JSON.stringify(err, null, 2))
      console.error('Failed to create batch (raw):', err)
      const detail = err?.message || err?.details || 'Lỗi không xác định'
      setError(`Không thể tạo lô hàng: ${detail}`)
    }
  }

  const handleCreateHarvest = async () => {
    if (!draftPondId || !draftHarvestDate || !draftWeight) {
      setError('Vui lòng nhập đầy đủ Ao, Ngày thu và Khối lượng')
      return
    }

    try {
      setError(null)
      const harvestDate = draftHarvestDate || new Date()
      
      // Calculate mock FCR and Survival Rate if not provided
      const weight = Number(draftWeight) || 0
      const size = Number(draftSize) || 30
      
      await ApiService.createHarvest({
        pondId: draftPondId,
        harvestDate,
        totalWeight: weight,
        averageSize: size,
        survivalRate: Number(draftSurvivalRate) || 85,
        fcr: Number(draftFcr) || 1.2,
        qualityNotes: draftQuality,
      } as any)

      // Refresh list
      const latestHarvests = await ApiService.getHarvests()
      setHarvests(latestHarvests)
      
      setHarvestDialogOpen(false)
      
      // Reset form
      setDraftPondId('')
      setDraftHarvestDate(new Date())
      setDraftWeight('')
      setDraftSize('')
      setDraftSurvivalRate('85')
      setDraftFcr('1.20')
      setDraftQuality('')
    } catch (err: any) {
      console.error('Failed to create harvest:', {
        message: err?.message,
        code: err?.code,
        details: err?.details,
        hint: err?.hint,
        raw: err,
      })
      const detail = err?.message || err?.details || 'Lỗi không xác định'
      setError(`Không thể tạo đợt thu hoạch: ${detail}`)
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
    draftUnitPrice,
    setDraftUnitPrice,
    
    draftPondId, setDraftPondId,
    draftHarvestDate, setDraftHarvestDate,
    draftWeight, setDraftWeight,
    draftSize, setDraftSize,
    draftSurvivalRate, setDraftSurvivalRate,
    draftFcr, setDraftFcr,
    draftQuality, setDraftQuality,

    harvestDialogOpen,
    setHarvestDialogOpen,
    batchDialogOpen,
    setBatchDialogOpen,
    qrDialogOpen,
    setQrDialogOpen,
    handleOpenBatchDialog,
    handleOpenQrForBatch,
    handleCreateBatch,
    handleCreateHarvest,
    handleExportHarvests,
    handleExportBatches,
  }
}
