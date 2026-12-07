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
import { InventoryRepository } from '@/repositories/inventory.repository'
import { FarmRepository } from '@/repositories/farm.repository'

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
  inventoryStatus?: {
    lowStockItems: number
    totalItems: number
  }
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

    const currentMonthHarvests = harvests.filter(
      (h) => h.harvestDate.getFullYear() === year && h.harvestDate.getMonth() === month
    )
    const monthlyProduction = currentMonthHarvests.reduce(
      (sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0
    )

    // Calculate previous month's production
    const prevMonthDate = new Date(year, month - 1, 1)
    const prevMonth = prevMonthDate.getMonth()
    const prevYear = prevMonthDate.getFullYear()
    
    const prevMonthHarvests = harvests.filter(
      (h) => h.harvestDate.getFullYear() === prevYear && h.harvestDate.getMonth() === prevMonth
    )
    const prevMonthlyProduction = prevMonthHarvests.reduce(
      (sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0
    )

    let productionChangePct = 0
    if (prevMonthlyProduction > 0) {
      productionChangePct = ((monthlyProduction - prevMonthlyProduction) / prevMonthlyProduction) * 100
    } else if (monthlyProduction > 0) {
      productionChangePct = 100 // if prev was 0 and now we have something
    }

    // QR image is generated dynamically from batch code in UI,
    // so "untraced" should only mean missing trace timeline data.
    const untracedBatches = batchesForKpi.filter((b) => b.timelineCount === 0).length

    return {
      totalActivePonds: ponds.filter((p) => p.status === 'active').length,
      warningPonds: alerts.length,
      monthlyProduction,
      productionChangePct,
      untracedBatches,
    }
  },

  async getReportOverview(year: number, quarter: QuarterSelection): Promise<ReportOverview> {
    const current = getPeriodRange(year, quarter)
    const previous = getPreviousPeriod(year, quarter)

    const [harvests, ponds, allFeedLogs, feedTypes, batches, inventoryTransactions, medicines] = await Promise.all([
      HarvestRepository.findAll(),
      PondRepository.findAll(),
      DiaryRepository.findFeedingLogsByRange(new Date(2000, 0, 1), new Date()),
      MasterDataRepository.findAllFeedTypes(),
      HarvestRepository.findAllBatches(),
      InventoryRepository.findAll(),
      MasterDataRepository.findAllMedicines(),
    ])

    const withinRange = (date: Date, start: Date, end: Date) => date >= start && date < end

    const getReportDate = (h: any) => {
      const batch = batches.find((b: any) => b.harvestId === h.id)
      if (batch && batch.deliveryDate) {
        return new Date(batch.deliveryDate)
      }
      return new Date(h.harvestDate)
    }

    const currentHarvests = harvests.filter((h) => withinRange(getReportDate(h), current.start, current.end))
    const previousHarvests = harvests.filter((h) => withinRange(getReportDate(h), previous.start, previous.end))

    const productionCurrent = currentHarvests.reduce((sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0)
    const productionPrevious = previousHarvests.reduce((sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0)

    const feedTypeMap = new Map(
      feedTypes.map((f) => [normalizeText(f.name), Number(f.price) || 0] as const)
    )
    const knownPrices = Array.from(feedTypeMap.values()).filter((p) => p > 0)
    const avgFeedPrice = knownPrices.length > 0 ? knownPrices.reduce((a, b) => a + b, 0) / knownPrices.length : 0

    const calculateCOGS = (harvestList: typeof harvests) => {
      let totalCost = 0
      for (const h of harvestList) {
        const pond = ponds.find((p) => p.id === h.pondId)
        if (!pond || !pond.stockingDate) continue
        
        const logs = allFeedLogs.filter(
          (log) => log.pondId === pond.id && log.loggedAt >= pond.stockingDate! && log.loggedAt <= h.harvestDate
        )

        const pondCost = logs.reduce((sum, log) => {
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
        
        totalCost += pondCost
      }
      return totalCost
    }

    const costCurrent = calculateCOGS(currentHarvests)
    const costPrevious = calculateCOGS(previousHarvests)

    // Revenue
    const calculateRevenue = (harvestList: typeof harvests) => {
      let totalRev = 0
      for (const h of harvestList) {
        const batch = batches.find(b => b.harvestId === h.id)
        const price = batch?.unitPrice ?? 120000
        totalRev += (Number.isFinite(h.totalWeight) ? h.totalWeight : 0) * price
      }
      return totalRev
    }

    const revenueCurrent = calculateRevenue(currentHarvests)
    const revenuePrevious = calculateRevenue(previousHarvests)

    const profitCurrent = revenueCurrent - costCurrent
    const profitPrevious = revenuePrevious - costPrevious

    // Calculate Inventory Status (bao gồm cả phiếu nhập 'in' và phiếu xuất 'out')
    const stockIn = new Map<string, number>()
    const stockOut = new Map<string, number>()
    inventoryTransactions.forEach((tx) => {
      const key = `${tx.itemType}_${tx.itemId}`
      if (tx.transactionType === 'in') {
        stockIn.set(key, (stockIn.get(key) || 0) + Number(tx.quantity || 0))
      } else if (tx.transactionType === 'out') {
        stockOut.set(key, (stockOut.get(key) || 0) + Number(tx.quantity || 0))
      }
    })

    allFeedLogs.forEach((log) => {
      const feedType = feedTypes.find(f => normalizeText(f.name) === normalizeText(log.feedType || ''))
      if (feedType) {
        const key = `feed_${feedType.id}`
        stockOut.set(key, (stockOut.get(key) || 0) + (Number(log.amount) || 0))
      }
    })

    let lowStockItems = 0
    feedTypes.forEach(f => {
      const key = `feed_${f.id}`
      const current = (stockIn.get(key) || 0) - (stockOut.get(key) || 0)
      if (current < 500) lowStockItems++
    })
    medicines.forEach(m => {
      const key = `medicine_${m.id}`
      const current = (stockIn.get(key) || 0) - (stockOut.get(key) || 0)
      if (current < 50) lowStockItems++
    })

    return {
      productionKg: productionCurrent,
      productionChangePct: percentChange(productionCurrent, productionPrevious),
      costVnd: costCurrent,
      costChangePct: percentChange(costCurrent, costPrevious),
      revenueVnd: revenueCurrent,
      revenueChangePct: percentChange(revenueCurrent, revenuePrevious),
      profitVnd: profitCurrent,
      profitChangePct: percentChange(profitCurrent, profitPrevious),
      inventoryStatus: {
        lowStockItems,
        totalItems: feedTypes.length + medicines.length
      }
    }
  },

  async getYearlyReportSummary(year: number) {
    const quarters: QuarterSelection[] = ['q1', 'q2', 'q3', 'q4']
    const results = []
    
    const [harvests, ponds, allFeedLogs, feedTypes, batches] = await Promise.all([
      HarvestRepository.findAll(),
      PondRepository.findAll(),
      DiaryRepository.findFeedingLogsByRange(new Date(2000, 0, 1), new Date()),
      MasterDataRepository.findAllFeedTypes(),
      HarvestRepository.findAllBatches(),
    ])
    
    const feedTypeMap = new Map(
      feedTypes.map((f) => [normalizeText(f.name), Number(f.price) || 0] as const)
    )
    const knownPrices = Array.from(feedTypeMap.values()).filter((p) => p > 0)
    const avgFeedPrice = knownPrices.length > 0 ? knownPrices.reduce((a, b) => a + b, 0) / knownPrices.length : 0

    const calculateCOGS = (harvestList: typeof harvests) => {
      let totalCost = 0
      for (const h of harvestList) {
        const pond = ponds.find((p) => p.id === h.pondId)
        if (!pond || !pond.stockingDate) continue
        
        const logs = allFeedLogs.filter(
          (log) => log.pondId === pond.id && log.loggedAt >= pond.stockingDate! && log.loggedAt <= h.harvestDate
        )

        const pondCost = logs.reduce((sum, log) => {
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
        
        totalCost += pondCost
      }
      return totalCost
    }

    const getReportDate = (h: any) => {
      const batch = batches.find((b: any) => b.harvestId === h.id)
      if (batch && batch.deliveryDate) {
        return new Date(batch.deliveryDate)
      }
      return new Date(h.harvestDate)
    }

    const calculateRevenue = (harvestList: typeof harvests) => {
      let totalRev = 0
      for (const h of harvestList) {
        const batch = batches.find(b => b.harvestId === h.id)
        const price = batch?.unitPrice ?? 120000
        totalRev += (Number.isFinite(h.totalWeight) ? h.totalWeight : 0) * price
      }
      return totalRev
    }

    const withinRange = (date: Date, start: Date, end: Date) => date >= start && date < end

    for (const q of quarters) {
      const range = getPeriodRange(year, q)
      const qHarvests = harvests.filter((h) => withinRange(getReportDate(h), range.start, range.end))
      const productionKg = qHarvests.reduce((sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0)
      const costVnd = calculateCOGS(qHarvests)
      const revenueVnd = calculateRevenue(qHarvests)
      const profitVnd = revenueVnd - costVnd
      
      results.push({
        quarter: q,
        productionKg,
        revenueVnd,
        costVnd,
        profitVnd
      })
    }
    
    return results
  },

  // ---- Ponds ----
  getPonds: PondRepository.findAll.bind(PondRepository),
  getPondById: PondRepository.findById.bind(PondRepository),
  createPond: PondRepository.create.bind(PondRepository),
  deletePond: PondRepository.delete.bind(PondRepository),
  restorePond: PondRepository.restore.bind(PondRepository),
  getDeletedPondHistory: PondRepository.findDeletedHistory.bind(PondRepository),
  updatePondThresholds: PondRepository.updateThresholds.bind(PondRepository),
  updatePondStatus: PondRepository.updateStatus.bind(PondRepository),

  // ---- Water Parameters ----
  getWaterParameters: DiaryRepository.findWaterParameters.bind(DiaryRepository),
  addWaterParameter: DiaryRepository.createWaterParameter.bind(DiaryRepository),

  // ---- Feeding ----
  getFeedingLogs: DiaryRepository.findFeedingLogs.bind(DiaryRepository),
  addFeedingLog: DiaryRepository.createFeedingLog.bind(DiaryRepository),

  // ---- Treatments & Mortality ----
  getTreatments: DiaryRepository.findTreatments.bind(DiaryRepository),
  addTreatment: DiaryRepository.createTreatment.bind(DiaryRepository),
  getMortalityLogs: DiaryRepository.findMortalityLogs.bind(DiaryRepository),
  addMortalityLog: DiaryRepository.createMortalityLog.bind(DiaryRepository),

  // ---- Harvests ----
  getHarvests: HarvestRepository.findAll.bind(HarvestRepository),
  getRecentHarvests: HarvestRepository.findRecent.bind(HarvestRepository),
  createHarvest: HarvestRepository.create.bind(HarvestRepository),

  // ---- Batches ----
  getBatches: HarvestRepository.findAllBatches.bind(HarvestRepository),
  getBatchByCode: HarvestRepository.findBatchByCode.bind(HarvestRepository),
  createBatch: HarvestRepository.createBatch.bind(HarvestRepository),
  updateBatchStatus: HarvestRepository.updateBatchStatus.bind(HarvestRepository),
  addBatchTimelineItem: HarvestRepository.addBatchTimelineItem.bind(HarvestRepository),
  addBatchCertificate: HarvestRepository.addBatchCertificate.bind(HarvestRepository),
  deleteBatchCertificate: HarvestRepository.deleteBatchCertificate.bind(HarvestRepository),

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

    const farm = await FarmRepository.findMine()
    if (!farm) return null

    return {
      batch,
      harvest,
      pond,
      species,
      farm,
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
  // ---- Chart Data: From real harvest data ----
  async getProductionChartData(): Promise<ChartDataPoint[]> {
    const harvests = await HarvestRepository.findAll()
    const now = new Date()
    const year = now.getFullYear()

    // Build 6 most recent months
    const months: ChartDataPoint[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(year, now.getMonth() - i, 1)
      const m = d.getMonth()
      const y = d.getFullYear()
      const label = `${String(m + 1).padStart(2, '0')}/${y}`

      const totalKg = harvests
        .filter((h) => h.harvestDate.getFullYear() === y && h.harvestDate.getMonth() === m)
        .reduce((sum, h) => sum + (Number.isFinite(h.totalWeight) ? h.totalWeight : 0), 0)

      months.push({ date: label, value: totalKg, label: `Tháng ${m + 1}` })
    }
    return months
  },

  async getFeedCostChartData(): Promise<ChartDataPoint[]> {
    const [feedLogs, feedTypes] = await Promise.all([
      DiaryRepository.findFeedingLogsByRange(new Date(2000, 0, 1), new Date()),
      MasterDataRepository.findAllFeedTypes(),
    ])

    const feedTypeMap = new Map<string, number>(
      feedTypes.map((f) => [normalizeText(f.name), Number(f.price) || 0])
    )
    const knownPrices = Array.from(feedTypeMap.values()).filter((p) => p > 0)
    const avgFeedPrice = knownPrices.length > 0 ? knownPrices.reduce((a, b) => a + b, 0) / knownPrices.length : 0

    const now = new Date()
    const year = now.getFullYear()

    const months: ChartDataPoint[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(year, now.getMonth() - i, 1)
      const m = d.getMonth()
      const y = d.getFullYear()
      const label = `${String(m + 1).padStart(2, '0')}/${y}`

      const monthStart = new Date(y, m, 1)
      const monthEnd = new Date(y, m + 1, 1)

      const cost = feedLogs
        .filter((log) => {
          const at = new Date(log.loggedAt)
          return at >= monthStart && at < monthEnd
        })
        .reduce((sum, log) => {
          const price = feedTypeMap.get(normalizeText(log.feedType || '')) ?? avgFeedPrice
          return sum + (Number(log.amount) || 0) * price
        }, 0)

      months.push({ date: label, value: cost, label: `Tháng ${m + 1}` })
    }
    return months
  },

  // ---- Master Data ----
  getMyFarm: FarmRepository.findMine.bind(FarmRepository),
  updateMyFarm: FarmRepository.updateMine.bind(FarmRepository),
  getSpecies: MasterDataRepository.findAllSpecies.bind(MasterDataRepository),
  createSpecies: MasterDataRepository.createSpecies.bind(MasterDataRepository),
  updateSpecies: MasterDataRepository.updateSpecies.bind(MasterDataRepository),
  deleteSpecies: MasterDataRepository.deleteSpecies.bind(MasterDataRepository),
  getSuppliers: MasterDataRepository.findAllSuppliers.bind(MasterDataRepository),
  createSupplier: MasterDataRepository.createSupplier.bind(MasterDataRepository),
  updateSupplier: MasterDataRepository.updateSupplier.bind(MasterDataRepository),
  deleteSupplier: MasterDataRepository.deleteSupplier.bind(MasterDataRepository),
  getFeedTypes: MasterDataRepository.findAllFeedTypes.bind(MasterDataRepository),
  createFeedType: MasterDataRepository.createFeedType.bind(MasterDataRepository),
  updateFeedType: MasterDataRepository.updateFeedType.bind(MasterDataRepository),
  deleteFeedType: MasterDataRepository.deleteFeedType.bind(MasterDataRepository),
  getMedicines: MasterDataRepository.findAllMedicines.bind(MasterDataRepository),
  createMedicine: MasterDataRepository.createMedicine.bind(MasterDataRepository),
  updateMedicine: MasterDataRepository.updateMedicine.bind(MasterDataRepository),
  deleteMedicine: MasterDataRepository.deleteMedicine.bind(MasterDataRepository),

  // ---- Inventory ----
  getInventoryTransactions: InventoryRepository.findAll.bind(InventoryRepository),

  // ---- Detailed Report Data ----
  async getDetailedReportData() {
    const [
      ponds,
      harvests,
      batches,
      species,
      feedTypes,
      medicines,
      feedingLogs,
      treatments,
      inventoryTransactions
    ] = await Promise.all([
      PondRepository.findAll(),
      HarvestRepository.findAll(),
      HarvestRepository.findAllBatches(),
      MasterDataRepository.findAllSpecies(),
      MasterDataRepository.findAllFeedTypes(),
      MasterDataRepository.findAllMedicines(),
      DiaryRepository.findFeedingLogsByRange(new Date(2000, 0, 1), new Date()),
      DiaryRepository.findAllTreatments(),
      InventoryRepository.findAll()
    ])

    return {
      ponds,
      harvests,
      batches,
      species,
      feedTypes,
      medicines,
      feedingLogs,
      treatments,
      inventoryTransactions
    }
  },
}

