// ============================================
// REPOSITORY - Mock Data Layer
// Sau này thay thế bằng API calls thật
// ============================================

import type {
  Pond,
  Species,
  WaterParameter,
  FeedingLog,
  Treatment,
  Harvest,
  Batch,
  Alert,
  Supplier,
  FeedType,
  Medicine,
} from '@/models/types'

export const mockSpecies: Species[] = [
  {
    id: '1',
    name: 'Tôm sú',
    scientificName: 'Penaeus monodon',
    phMin: 7.5,
    phMax: 8.5,
    doMin: 4,
    tempMin: 26,
    tempMax: 32,
    createdAt: new Date(),
  },
  {
    id: '2',
    name: 'Tôm thẻ chân trắng',
    scientificName: 'Litopenaeus vannamei',
    phMin: 7.8,
    phMax: 8.3,
    doMin: 5,
    tempMin: 28,
    tempMax: 33,
    createdAt: new Date(),
  },
  {
    id: '3',
    name: 'Cá tra',
    scientificName: 'Pangasius hypophthalmus',
    phMin: 6.5,
    phMax: 8.0,
    doMin: 3,
    tempMin: 25,
    tempMax: 30,
    createdAt: new Date(),
  },
]

export const mockPonds: Pond[] = [
  {
    id: '1',
    farmId: '1',
    code: 'A01',
    name: 'Ao A01',
    speciesId: '1',
    species: mockSpecies[0],
    status: 'active',
    area: 5000,
    stockingDate: new Date('2025-01-15'),
    stockingQuantity: 100000,
    daysInCulture: 88,
    createdAt: new Date(),
  },
  {
    id: '2',
    farmId: '1',
    code: 'A02',
    name: 'Ao A02',
    speciesId: '2',
    species: mockSpecies[1],
    status: 'warning',
    area: 4500,
    stockingDate: new Date('2025-02-01'),
    stockingQuantity: 80000,
    daysInCulture: 71,
    createdAt: new Date(),
  },
  {
    id: '3',
    farmId: '1',
    code: 'A03',
    name: 'Ao A03',
    speciesId: '1',
    species: mockSpecies[0],
    status: 'active',
    area: 6000,
    stockingDate: new Date('2025-02-10'),
    stockingQuantity: 120000,
    daysInCulture: 62,
    createdAt: new Date(),
  },
  {
    id: '4',
    farmId: '1',
    code: 'B01',
    name: 'Ao B01',
    speciesId: '2',
    species: mockSpecies[1],
    status: 'resting',
    area: 5500,
    createdAt: new Date(),
  },
  {
    id: '5',
    farmId: '1',
    code: 'B02',
    name: 'Ao B02',
    speciesId: '3',
    species: mockSpecies[2],
    status: 'cleaning',
    area: 4000,
    createdAt: new Date(),
  },
  {
    id: '6',
    farmId: '1',
    code: 'C01',
    name: 'Ao C01',
    speciesId: '1',
    species: mockSpecies[0],
    status: 'error',
    area: 5200,
    stockingDate: new Date('2025-01-20'),
    stockingQuantity: 90000,
    daysInCulture: 83,
    createdAt: new Date(),
  },
]

export const mockWaterParams: WaterParameter[] = Array.from({ length: 7 }, (_, i) => ({
  id: `wp-${i}`,
  pondId: '1',
  ph: 7.8 + Math.random() * 0.4 - 0.2,
  dissolvedOxygen: 5.5 + Math.random() * 1 - 0.5,
  temperature: 29 + Math.random() * 2 - 1,
  salinity: 15 + Math.random() * 2 - 1,
  measuredAt: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000),
  createdAt: new Date(),
}))

export const mockFeedingLogs: FeedingLog[] = [
  {
    id: '1',
    pondId: '1',
    feedType: 'Thức ăn công nghiệp CP',
    amount: 150,
    session: 'morning',
    notes: 'Tôm ăn mạnh',
    loggedAt: new Date(),
    createdAt: new Date(),
  },
  {
    id: '2',
    pondId: '1',
    feedType: 'Thức ăn công nghiệp CP',
    amount: 180,
    session: 'afternoon',
    loggedAt: new Date(),
    createdAt: new Date(),
  },
  {
    id: '3',
    pondId: '1',
    feedType: 'Thức ăn công nghiệp Uni',
    amount: 120,
    session: 'evening',
    loggedAt: new Date(),
    createdAt: new Date(),
  },
]

export const mockTreatments: Treatment[] = [
  {
    id: '1',
    pondId: '2',
    diseaseName: 'Đốm trắng',
    medicineName: 'Vitamin C',
    dosage: '5g/kg thức ăn',
    startDate: new Date('2025-03-01'),
    endDate: new Date('2025-03-07'),
    notes: 'Xử lý đợt 1',
    createdAt: new Date(),
  },
]

export const mockHarvests: Harvest[] = [
  {
    id: '1',
    pondId: '1',
    harvestDate: new Date('2025-04-01'),
    totalWeight: 3500,
    averageSize: 30,
    survivalRate: 85,
    fcr: 1.2,
    qualityNotes: 'Chất lượng tốt',
    createdAt: new Date(),
  },
  {
    id: '2',
    pondId: '2',
    harvestDate: new Date('2025-03-28'),
    totalWeight: 2800,
    averageSize: 35,
    survivalRate: 78,
    fcr: 1.4,
    createdAt: new Date(),
  },
  {
    id: '3',
    pondId: '3',
    harvestDate: new Date('2025-03-25'),
    totalWeight: 4200,
    averageSize: 28,
    survivalRate: 88,
    fcr: 1.15,
    createdAt: new Date(),
  },
]

export const mockBatches: Batch[] = [
  {
    id: '1',
    harvestId: '1',
    batchCode: 'LOT-2025-0401-001',
    customerName: 'Công ty TNHH Thủy sản Minh Phú',
    deliveryDate: new Date('2025-04-02'),
    qrCode: 'https://example.com/trace/LOT-2025-0401-001',
    createdAt: new Date(),
  },
]

export const mockAlerts: Alert[] = [
  {
    id: '1',
    pondId: '2',
    pondName: 'Ao A02',
    type: 'ph',
    message: 'pH vượt ngưỡng trên',
    value: 8.7,
    threshold: { min: 7.8, max: 8.3 },
    severity: 'warning',
    createdAt: new Date(),
  },
  {
    id: '2',
    pondId: '6',
    pondName: 'Ao C01',
    type: 'do',
    message: 'Oxy hòa tan quá thấp',
    value: 3.2,
    threshold: { min: 4, max: 10 },
    severity: 'error',
    createdAt: new Date(),
  },
]

export const mockSuppliers: Supplier[] = [
  {
    id: '1',
    name: 'Công ty Giống CP Việt Nam',
    type: 'seed',
    phone: '0901234567',
    address: 'Bình Dương',
    createdAt: new Date(),
  },
  {
    id: '2',
    name: 'Cargill Vietnam',
    type: 'feed',
    phone: '0907654321',
    address: 'Đồng Nai',
    createdAt: new Date(),
  },
]

export const mockFeedTypes: FeedType[] = [
  {
    id: '1',
    name: 'Thức ăn khởi động',
    brand: 'CP',
    protein: 42,
    price: 45000,
    createdAt: new Date(),
  },
  {
    id: '2',
    name: 'Thức ăn tăng trưởng',
    brand: 'Uni-President',
    protein: 38,
    price: 38000,
    createdAt: new Date(),
  },
]

export const mockMedicines: Medicine[] = [
  {
    id: '1',
    name: 'Vitamin C',
    type: 'vitamin',
    usage: 'Tăng sức đề kháng',
    withdrawalPeriod: 0,
    createdAt: new Date(),
  },
  {
    id: '2',
    name: 'EM goc',
    type: 'probiotic',
    usage: 'Xử lý nước',
    withdrawalPeriod: 0,
    createdAt: new Date(),
  },
]
