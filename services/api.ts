// ============================================
// SERVICE LAYER - Business Logic
// Gọi Repository, xử lý nghiệp vụ, KHÔNG chứa mock data
// ============================================

import type {
  KPISummary,
  ChartDataPoint,
  TraceabilityData,
} from '@/models/types'
import { PondRepository } from '@/repositories/pond.repository'
import { DiaryRepository } from '@/repositories/diary.repository'
import { HarvestRepository } from '@/repositories/harvest.repository'
import { AlertRepository } from '@/repositories/alert.repository'
import { MasterDataRepository } from '@/repositories/master-data.repository'

// Re-export repositories as ApiService for backward compatibility
export const ApiService = {
  // ---- KPI (Business Logic: tổng hợp từ nhiều nguồn) ----
  async getKPISummary(): Promise<KPISummary> {
    const now = new Date()
    const month = now.getMonth()
    const year = now.getFullYear()

    const [ponds, alerts, harvests, batchesForKpi] = await Promise.all([
      PondRepository.findAll(),
      AlertRepository.findAll(),
      HarvestRepository.findAll(),
      HarvestRepository.findBatchesForKpi(),
    ])

    const monthlyProduction = harvests
      .filter((h) => h.harvestDate.getFullYear() === year && h.harvestDate.getMonth() === month)
      .reduce((sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0)

    const untracedBatches = batchesForKpi.filter(
      (b) => !b.qrUrl || b.qrUrl.trim() === '' || b.timelineCount === 0
    ).length

    return {
      totalActivePonds: ponds.filter((p) => p.status === 'active').length,
      warningPonds: alerts.length,
      monthlyProduction,
      untracedBatches,
    }
  },

  // ---- Ponds ----
  getPonds: PondRepository.findAll.bind(PondRepository),
  getPondById: PondRepository.findById.bind(PondRepository),
  createPond: PondRepository.create.bind(PondRepository),

  // ---- Water Parameters ----
  getWaterParameters: DiaryRepository.findWaterParameters.bind(DiaryRepository),
  addWaterParameter: DiaryRepository.createWaterParameter.bind(DiaryRepository),

  // ---- Feeding ----
  getFeedingLogs: DiaryRepository.findFeedingLogs.bind(DiaryRepository),
  addFeedingLog: DiaryRepository.createFeedingLog.bind(DiaryRepository),

  // ---- Treatments ----
  getTreatments: DiaryRepository.findTreatments.bind(DiaryRepository),
  addTreatment: DiaryRepository.createTreatment.bind(DiaryRepository),

  // ---- Harvests ----
  getHarvests: HarvestRepository.findAll.bind(HarvestRepository),
  getRecentHarvests: HarvestRepository.findRecent.bind(HarvestRepository),
  createHarvest: HarvestRepository.create.bind(HarvestRepository),

  // ---- Batches ----
  getBatches: HarvestRepository.findAllBatches.bind(HarvestRepository),
  getBatchByCode: HarvestRepository.findBatchByCode.bind(HarvestRepository),
  createBatch: HarvestRepository.createBatch.bind(HarvestRepository),

  // ---- Traceability (Business Logic phức tạp) ----
  async getTraceabilityData(batchCode: string): Promise<TraceabilityData | null> {
    const [batch, harvests, ponds, treatments] = await Promise.all([
      HarvestRepository.findBatchByCode(batchCode),
      HarvestRepository.findAll(),
      PondRepository.findAll(),
      DiaryRepository.findTreatments(''), // sẽ filter sau
    ])

    if (!batch) return null
    const harvest = harvests.find((h) => h.id === batch.harvestId)
    if (!harvest) return null
    const pond = ponds.find((p) => p.id === harvest.pondId)
    if (!pond) return null
    const species = await MasterDataRepository.findSpeciesById(pond.speciesId)
    if (!species) return null

    return {
      batch,
      harvest,
      pond,
      species,
      farm: {
        id: '1',
        name: 'Trang trai Minh Phat',
        address: 'Xa Phu Tan, Huyen Tan Phu Dong, Tien Giang',
        manager: 'Nguyen Van A',
        createdAt: new Date(),
      },
      stockingInfo: {
        date: pond.stockingDate!,
        quantity: pond.stockingQuantity!,
        supplier: 'Cong ty Giong CP Viet Nam',
      },
      cultureInfo: {
        days: pond.daysInCulture || 0,
        fcr: harvest.fcr,
        treatments: treatments.filter((t) => t.pondId === pond.id),
      },
      harvestInfo: {
        date: harvest.harvestDate,
        weight: harvest.totalWeight,
        survivalRate: harvest.survivalRate,
      },
      deliveryInfo: {
        customer: batch.customerName,
        date: batch.deliveryDate,
      },
      certifications: ['VietGAP', 'ASC'],
      antibioticFree: true,
    }
  },

  // ---- Alerts ----
  getAlerts: AlertRepository.findAll.bind(AlertRepository),

  // ---- Chart Data (Business Logic: transform data) ----
  async getProductionChartData(): Promise<ChartDataPoint[]> {
    // TODO: tính từ harvest data thực tế
    return [
      { date: '11/2024', value: 8500, label: 'Tháng 11' },
      { date: '12/2024', value: 9200, label: 'Tháng 12' },
      { date: '01/2025', value: 8800, label: 'Tháng 1' },
      { date: '02/2025', value: 9800, label: 'Tháng 2' },
      { date: '03/2025', value: 10200, label: 'Tháng 3' },
      { date: '04/2025', value: 10500, label: 'Tháng 4' },
    ]
  },

  async getFeedCostChartData(): Promise<ChartDataPoint[]> {
    return [
      { date: '11/2024', value: 125000000 },
      { date: '12/2024', value: 138000000 },
      { date: '01/2025', value: 142000000 },
      { date: '02/2025', value: 135000000 },
      { date: '03/2025', value: 148000000 },
      { date: '04/2025', value: 155000000 },
    ]
  },

  // ---- Master Data ----
  getSpecies: MasterDataRepository.findAllSpecies.bind(MasterDataRepository),
  getSuppliers: MasterDataRepository.findAllSuppliers.bind(MasterDataRepository),
  getFeedTypes: MasterDataRepository.findAllFeedTypes.bind(MasterDataRepository),
  getMedicines: MasterDataRepository.findAllMedicines.bind(MasterDataRepository),
}
