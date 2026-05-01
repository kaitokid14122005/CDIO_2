// ============================================
// SHARED FORMATTERS - lib/formatters.ts
// Tập trung tất cả hàm format để tránh lặp code
// ============================================

export const formatDate = (date: Date): string =>
  new Date(date).toLocaleDateString('vi-VN')

export const formatDateTime = (date: Date): string =>
  new Date(date).toLocaleString('vi-VN')

export const formatWeight = (kg: number): string =>
  `${kg.toLocaleString('vi-VN')} kg`

export const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)

export const getSessionLabel = (session: string): string => {
  const labels: Record<string, string> = {
    morning: 'Sáng',
    afternoon: 'Chiều',
    evening: 'Tối',
  }
  return labels[session] || session
}

export const getStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    active: 'Đang nuôi',
    resting: 'Nghỉ',
    cleaning: 'Vệ sinh',
    warning: 'Cảnh báo',
    error: 'Lỗi',
  }
  return labels[status] || status
}

export const getStatusColor = (status: string): string => {
  const colors: Record<string, string> = {
    active: 'text-green-600',
    resting: 'text-blue-500',
    cleaning: 'text-yellow-500',
    warning: 'text-orange-500',
    error: 'text-red-500',
  }
  return colors[status] || 'text-muted-foreground'
}
