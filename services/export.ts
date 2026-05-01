// ============================================
// EXPORT SERVICE - Excel Export Functionality
// ============================================

import * as XLSX from 'xlsx'

// Generic export function
export function exportToExcel<T extends Record<string, unknown>>(
  data: T[],
  filename: string,
  sheetName: string = 'Sheet1',
  columnHeaders?: Record<keyof T, string>
): void {
  // Transform data with custom headers if provided
  const transformedData = columnHeaders
    ? data.map((row) => {
        const newRow: Record<string, unknown> = {}
        for (const [key, value] of Object.entries(row)) {
          const header = columnHeaders[key as keyof T] || key
          newRow[header] = value
        }
        return newRow
      })
    : data

  // Create workbook and worksheet
  const worksheet = XLSX.utils.json_to_sheet(transformedData)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)

  // Auto-size columns
  const maxWidths: number[] = []
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')

  for (let C = range.s.c; C <= range.e.c; ++C) {
    let maxWidth = 10
    for (let R = range.s.r; R <= range.e.r; ++R) {
      const cellAddress = XLSX.utils.encode_cell({ r: R, c: C })
      const cell = worksheet[cellAddress]
      if (cell && cell.v) {
        const cellWidth = String(cell.v).length
        if (cellWidth > maxWidth) maxWidth = cellWidth
      }
    }
    maxWidths.push(Math.min(maxWidth + 2, 50))
  }

  worksheet['!cols'] = maxWidths.map((w) => ({ wch: w }))

  // Generate file and trigger download
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}

// Pond data export
export function exportPondsToExcel(
  ponds: {
    code: string
    name: string
    species?: { name: string }
    status: string
    area: number
    stockingDate?: Date
    stockingQuantity?: number
    daysInCulture?: number
  }[]
): void {
  const exportData = ponds.map((pond) => ({
    'Ma Ao': pond.code,
    'Ten Ao': pond.name,
    'Loai Nuoi': pond.species?.name || '-',
    'Trang Thai': getStatusLabel(pond.status),
    'Dien Tich (m2)': pond.area,
    'Ngay Tha Giong': pond.stockingDate
      ? formatDate(pond.stockingDate)
      : '-',
    'So Luong Tha': pond.stockingQuantity || '-',
    'Ngay Nuoi': pond.daysInCulture ? `${pond.daysInCulture} ngay` : '-',
  }))

  exportToExcel(exportData, 'danh-sach-ao', 'Danh Sach Ao')
}

// Water parameters export
export function exportWaterParametersToExcel(
  params: {
    measuredAt: Date
    ph: number
    dissolvedOxygen: number
    temperature: number
    salinity: number
  }[],
  pondName: string
): void {
  const exportData = params.map((param) => ({
    'Thoi Diem': formatDateTime(param.measuredAt),
    'pH': param.ph.toFixed(2),
    'DO (mg/L)': param.dissolvedOxygen.toFixed(2),
    'Nhiet Do (°C)': param.temperature.toFixed(1),
    'Do Man (‰)': param.salinity.toFixed(1),
  }))

  exportToExcel(exportData, `thong-so-nuoc-${pondName}`, 'Thong So Nuoc')
}

// Feeding logs export
export function exportFeedingLogsToExcel(
  logs: {
    loggedAt: Date
    feedType: string
    amount: number
    session: string
    notes?: string
  }[]
): void {
  const exportData = logs.map((log) => ({
    'Ngay': formatDate(log.loggedAt),
    'Loai Thuc An': log.feedType,
    'Khoi Luong (kg)': log.amount,
    'Ca': getSessionLabel(log.session),
    'Ghi Chu': log.notes || '-',
  }))

  exportToExcel(exportData, 'nhat-ky-cho-an', 'Nhat Ky Cho An')
}

// Harvest export
export function exportHarvestsToExcel(
  harvests: {
    harvestDate: Date
    pond?: { name: string }
    totalWeight: number
    averageSize: number
    survivalRate: number
    fcr: number
    qualityNotes?: string
  }[]
): void {
  const exportData = harvests.map((harvest) => ({
    'Ngay Thu Hoach': formatDate(harvest.harvestDate),
    'Ao': harvest.pond?.name || '-',
    'Khoi Luong (kg)': harvest.totalWeight,
    'Kich Co (con/kg)': harvest.averageSize,
    'Ty Le Song (%)': harvest.survivalRate,
    'FCR': harvest.fcr.toFixed(2),
    'Ghi Chu': harvest.qualityNotes || '-',
  }))

  exportToExcel(exportData, 'thu-hoach', 'Thu Hoach')
}

// Batch export
export function exportBatchesToExcel(
  batches: {
    batchCode: string
    harvest?: { harvestDate: Date; totalWeight: number }
    customerName: string
    deliveryDate: Date
  }[]
): void {
  const exportData = batches.map((batch) => ({
    'Ma Lo': batch.batchCode,
    'Ngay Thu Hoach': batch.harvest
      ? formatDate(batch.harvest.harvestDate)
      : '-',
    'Khoi Luong (kg)': batch.harvest?.totalWeight || '-',
    'Khach Hang': batch.customerName,
    'Ngay Giao': formatDate(batch.deliveryDate),
  }))

  exportToExcel(exportData, 'lo-hang', 'Lo Hang')
}

// Helper functions
function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString('vi-VN')
}

function formatDateTime(date: Date): string {
  return new Date(date).toLocaleString('vi-VN')
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    active: 'Dang Nuoi',
    resting: 'Nghi',
    cleaning: 'Ve Sinh',
    warning: 'Canh Bao',
    error: 'Loi',
  }
  return labels[status] || status
}

function getSessionLabel(session: string): string {
  const labels: Record<string, string> = {
    morning: 'Sang',
    afternoon: 'Chieu',
    evening: 'Toi',
  }
  return labels[session] || session
}
