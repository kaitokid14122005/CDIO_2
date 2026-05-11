import { differenceInCalendarDays } from 'date-fns'

function toLocalCalendarDay(input: string | Date): Date | null {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null
    return new Date(input.getFullYear(), input.getMonth(), input.getDate())
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(input).trim())
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  }
  const t = new Date(input)
  if (Number.isNaN(t.getTime())) return null
  return new Date(t.getFullYear(), t.getMonth(), t.getDate())
}

/**
 * Số ngày nuôi theo lịch: ngày thả giống = ngày nuôi thứ 1 (cùng ngày bắt đầu nuôi).
 * Ngày thả trong tương lai → undefined.
 */
export function computeDaysInCulture(
  stockingDate: string | Date | null | undefined
): number | undefined {
  if (stockingDate == null || stockingDate === '') return undefined
  const start = toLocalCalendarDay(stockingDate)
  if (!start) return undefined
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diff = differenceInCalendarDays(today, start)
  if (diff < 0) return undefined
  return diff + 1
}
