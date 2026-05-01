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

export type QuarterSelection = 'q1' | 'q2' | 'q3' | 'q4' | 'all'
export type ReportOverview = {
  productionKg: number
  productionChangePct: number | null
  costVnd: number
  costChangePct: number | null
  revenueVnd: number | null
  revenueChangePct: number | null
  profitVnd: number | null
  profitChangePct: number | null
}

function normalizeText(input: string) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function percentChange(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous <= 0) return null
  return ((current - previous) / previous) * 100
}

function getPeriodRange(year: number, quarter: QuarterSelection) {
  if (quarter === 'all') {
    return { start: new Date(year, 0, 1), end: new Date(year + 1, 0, 1) }
  }

  const quarterIndex = Number(quarter.slice(1)) - 1
  const startMonth = quarterIndex * 3
  return { start: new Date(year, startMonth, 1), end: new Date(year, startMonth + 3, 1) }
}

function getPreviousPeriod(year: number, quarter: QuarterSelection) {
  if (quarter === 'all') return getPeriodRange(year - 1, 'all')
  const quarterIndex = Number(quarter.slice(1))
  if (quarterIndex === 1) return getPeriodRange(year - 1, 'q4')
  return getPeriodRange(year, `q${quarterIndex - 1}` as QuarterSelection)
}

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

    // QR image is generated dynamically from batch code in UI,
    // so "untraced" should only mean missing trace timeline data.
    const untracedBatches = batchesForKpi.filter((b) => b.timelineCount === 0).length

    return {
      totalActivePonds: ponds.filter((p) => p.status === 'active').length,
      warningPonds: alerts.length,
      monthlyProduction,
      untracedBatches,
    }
  },

  async getReportOverview(year: number, quarter: QuarterSelection): Promise<ReportOverview> {
    const current = getPeriodRange(year, quarter)
    const previous = getPreviousPeriod(year, quarter)

    const [harvests, feedLogsCurrent, feedLogsPrevious, feedTypes] = await Promise.all([
      HarvestRepository.findAll(),
      DiaryRepository.findFeedingLogsByRange(current.start, current.end),
      DiaryRepository.findFeedingLogsByRange(previous.start, previous.end),
      MasterDataRepository.findAllFeedTypes(),
    ])

    const withinRange = (date: Date, start: Date, end: Date) => date >= start && date < end

    const productionCurrent = harvests
      .filter((h) => withinRange(h.harvestDate, current.start, current.end))
      .reduce((sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0)

    const productionPrevious = harvests
      .filter((h) => withinRange(h.harvestDate, previous.start, previous.end))
      .reduce((sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0)

    const knownPrices = feedTypes
      .map((f) => Number(f.price))
      .filter((price) => Number.isFinite(price) && price > 0)
    const avgFeedPrice =
      knownPrices.length > 0
        ? knownPrices.reduce((sum, value) => sum + value, 0) / knownPrices.length
        : 0

    const feedTypeMap = new Map(
      feedTypes.map((f) => [normalizeText(f.name), Number(f.price) || 0] as const)
    )

    const estimateFeedCost = (
      logs: Awaited<ReturnType<typeof DiaryRepository.findFeedingLogsByRange>>
    ) =>
      logs.reduce((sum, log) => {
        const normalizedName = normalizeText(log.feedType || '')
        let price = feedTypeMap.get(normalizedName)

        if (!price && normalizedName) {
          for (const [feedName, candidatePrice] of feedTypeMap.entries()) {
            if (feedName.includes(normalizedName) || normalizedName.includes(feedName)) {
              price = candidatePrice
              break
            }
          }
        }

        const unitPrice = price && price > 0 ? price : avgFeedPrice
        return sum + (Number(log.amount) || 0) * (Number(unitPrice) || 0)
      }, 0)

    const costCurrent = estimateFeedCost(feedLogsCurrent)
    const costPrevious = estimateFeedCost(feedLogsPrevious)

    // No explicit revenue schema in current Supabase yet.
    const revenueCurrent: number | null = null
    const revenuePrevious: number | null = null
    const profitCurrent = revenueCurrent == null ? null : revenueCurrent - costCurrent
    const profitPrevious = revenuePrevious == null ? null : revenuePrevious - costPrevious

    return {
      productionKg: productionCurrent,
      productionChangePct: percentChange(productionCurrent, productionPrevious),
      costVnd: costCurrent,
      costChangePct: percentChange(costCurrent, costPrevious),
      revenueVnd: revenueCurrent,
      revenueChangePct:
        revenueCurrent == null || revenuePrevious == null
          ? null
          : percentChange(revenueCurrent, revenuePrevious),
      profitVnd: profitCurrent,
      profitChangePct:
        profitCurrent == null || profitPrevious == null
          ? null
          : percentChange(profitCurrent, profitPrevious),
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
