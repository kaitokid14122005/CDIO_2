// ============================================
// MODELS - Data Types & Interfaces
// ============================================

// Pond Status
export type PondStatus = 'active' | 'resting' | 'cleaning' | 'warning' | 'error'

// Species
export interface Species {
  id: string
  name: string
  scientificName?: string
  phMin: number
  phMax: number
  doMin: number
  tempMin: number
  tempMax: number
  createdAt: Date
}

// Farm
export interface Farm {
  id: string
  name: string
  address: string
  manager: string
  phone?: string
  createdAt: Date
}

export interface DeletedPondHistory {
  id: string
  originalPondId: string
  code: string
  name: string
  speciesName?: string | null
  status?: string | null
  area?: number | null
  stockingDate?: Date | null
  cultureStartDate?: Date | null
  stockingQuantity?: number | null
  iotDeviceId?: string | null
  deletedAt: Date
  isRestored: boolean
}

// Pond
export interface Pond {
  id: string
  farmId: string
  code: string
  name: string
  speciesId: string
  species?: Species
  status: PondStatus
  area: number // m²
  stockingDate?: Date
  cultureStartDate?: Date
  stockingQuantity?: number
  daysInCulture?: number
  createdAt: Date
  // Custom IoT alert thresholds (overrides species defaults when set)
  phMin?: number
  phMax?: number
  doMin?: number
  doMax?: number
  tempMin?: number
  tempMax?: number
  salinityMin?: number
  salinityMax?: number
  /** Mã thiết bị gửi trong JSON ingest (deviceId); khớp thì ingest + cảnh báo gắn đúng ao */
  iotDeviceId?: string | null
}

// Water Parameters
export interface WaterParameter {
  id: string
  pondId: string
  ph: number
  dissolvedOxygen: number // mg/L
  temperature: number // °C
  salinity: number // ‰
  measuredAt: Date
  createdAt: Date
}

// Feeding Log
export interface FeedingLog {
  id: string
  pondId: string
  feedType: string
  amount: number // kg
  session: 'morning' | 'afternoon' | 'evening'
  notes?: string
  loggedAt: Date
  createdAt: Date
}

// Disease & Treatment
export interface Treatment {
  id: string
  pondId: string
  diseaseName: string
  medicineName: string
  dosage: string
  startDate: Date
  endDate?: Date
  notes?: string
  createdAt: Date
}

// Mortality Log
export interface MortalityLog {
  id: string
  pondId: string
  quantity: number
  cause?: string
  loggedAt: Date
  createdAt: Date
}

// Harvest
export interface Harvest {
  id: string
  pondId: string
  pond?: Pond
  harvestDate: Date
  totalWeight: number // kg
  averageSize: number // con/kg
  survivalRate: number // %
  fcr: number // Feed Conversion Ratio
  qualityNotes?: string
  createdAt: Date
}

// Batch / Lot
export interface Batch {
  id: string
  harvestId: string
  harvest?: Harvest
  batchCode: string
  customerName: string
  deliveryDate: Date
  qrCode: string
  unitPrice?: number
  createdAt: Date
}

// Supplier
export interface Supplier {
  id: string
  name: string
  type: 'seed' | 'feed' | 'medicine' | 'equipment'
  phone?: string
  address?: string
  createdAt: Date
}

// Feed Type
export interface FeedType {
  id: string
  name: string
  brand?: string
  protein?: number // %
  price?: number
  createdAt: Date
}

// Medicine
export interface Medicine {
  id: string
  name: string
  type: 'antibiotic' | 'vitamin' | 'probiotic' | 'chemical' | 'other'
  usage?: string
  withdrawalPeriod?: number // days
  price?: number
  createdAt: Date
}

// KPI Summary
export interface KPISummary {
  totalActivePonds: number
  monthlyProduction: number
  productionChangePct?: number
  warningPonds: number
  untracedBatches: number
}

// Traceability Data
export interface TraceabilityData {
  batch: Batch
  harvest: Harvest
  pond: Pond
  species: Species
  farm: Farm
  stockingInfo: {
    date: Date
    quantity: number
    supplier?: string
  }
  cultureInfo: {
    days: number
    fcr: number
    treatments: Treatment[]
  }
  harvestInfo: {
    date: Date
    weight: number
    survivalRate: number
  }
  deliveryInfo: {
    customer: string
    date: Date
  }
  certifications?: string[]
  antibioticFree: boolean
}

// Chart Data
export interface ChartDataPoint {
  date: string
  value: number
  label?: string
}

// Alert
export interface Alert {
  id: string
  pondId: string
  pondName: string
  type: 'ph' | 'do' | 'temperature' | 'salinity'
  message: string
  value: number
  threshold: { min: number; max: number }
  severity: 'warning' | 'error'
  createdAt: Date
}

// Inventory Transaction
export interface InventoryTransaction {
  id: string
  itemType: 'feed' | 'medicine'
  itemId: string
  transactionType: 'in' | 'out'
  quantity: number
  unitPrice?: number
  notes?: string
  transactionDate: Date
  createdAt: Date
}

// ============================================
// IoT Devices, Electrical Safety & Maintenance
// ============================================
export type DeviceStatus = 'active' | 'maintenance' | 'offline' | 'retired'
export type PowerSourceType = 'solar_12v' | 'battery_dc' | 'isolated_ac_dc'
export type MaintenanceAction =
  | 'safety_check'
  | 'clean_biofouling'
  | 'calibrate'
  | 'replace_probe'
  | 'battery_check'
export type FishBehaviorStatus =
  | 'normal'
  | 'avoiding_probe'
  | 'surface_gasping'
  | 'erratic'
export type SafetyVerdict = 'safe' | 'warning' | 'danger'

export interface IotDevice {
  id: string
  pondId: string
  pondName?: string
  deviceCode: string
  name: string
  positionLabel: string
  depthCm: number
  powerSource: PowerSourceType
  galvanicIsolation: boolean
  deviceApiKey?: string | null
  installedAt: Date
  lastSeenAt?: Date | null
  status: DeviceStatus
  latestBattery?: number | null
  latestRssi?: number | null
  latestQualityFlag?: 'good' | 'suspect' | 'error'
}

export interface SensorCalibration {
  id: string
  deviceCode: string
  pondId?: string | null
  sensorType: 'ph' | 'do' | 'temperature' | 'salinity'
  calibratedAt: Date
  nextDueAt: Date
  referenceValue: number
  measuredValue: number
  driftOffset: number
  technician?: string
  notes?: string
}

export interface DeviceMaintenanceLog {
  id: string
  deviceCode: string
  pondId?: string | null
  performedAt: Date
  action: MaintenanceAction
  strayVoltageAcMv?: number | null
  strayVoltageDcMv?: number | null
  insulationMohm?: number | null
  rcd30maOk: boolean
  crossProbeOk: boolean
  fishBehavior: FishBehaviorStatus
  safetyVerdict: SafetyVerdict
  technician?: string
  notes?: string
}


