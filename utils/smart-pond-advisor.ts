import { differenceInCalendarDays } from 'date-fns'
import type { Medicine, MortalityLog, Pond, Treatment, WaterParameter } from '@/models/types'

export type SmartPondAdvice = {
  estimatedAliveCount: number | null
  survivalRatePct: number | null
  estimatedAvgWeightGram: number
  estimatedSizePerKg: number
  estimatedBiomassKg: number | null
  recommendedDailyFeedKg: number | null
  feedAdjustmentStatus: 'optimal' | 'reduce' | 'stop'
  feedAdjustmentReason: string
  sessionSplitKg: {
    morning: number
    afternoon: number
    evening: number
  } | null
  harvestSafety: {
    safeToHarvest: boolean
    daysRemaining: number
    lastMedicineName: string | null
    verdict: string
  }
}

function normalize(s?: string | null): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function computeSmartPondAdvice(params: {
  pond: Pond
  latestWater?: WaterParameter | null
  mortalityLogs: MortalityLog[]
  treatments: Treatment[]
  medicines: Medicine[]
}): SmartPondAdvice {
  const { pond, latestWater, mortalityLogs, treatments, medicines } = params
  const doc = Math.max(1, pond.daysInCulture ?? 30)
  const speciesNorm = normalize(pond.species?.name)
  const isShrimp = /tom|shrimp/i.test(speciesNorm)

  // 1. Ước tính tăng trưởng trung bình theo ngày nuôi (DOC) và loài nuôi
  let estimatedAvgWeightGram: number
  if (isShrimp) {
    // Tôm thẻ/tôm sú: ~0.25g/ngày ở giai đoạn đầu -> 20-30g ở 90-110 ngày
    estimatedAvgWeightGram = Math.min(40, Math.max(1.5, Number((doc * 0.24).toFixed(1))))
  } else {
    // Cá tra / cá nước ngọt: ~6-9g/ngày -> ~800-1000g ở 120-150 ngày
    estimatedAvgWeightGram = Math.min(1500, Math.max(15, Math.round(doc * 6.5)))
  }
  const estimatedSizePerKg = Math.max(1, Math.round(1000 / estimatedAvgWeightGram))

  // 2. Ước tính quần đàn còn sống & sinh khối (kg)
  const stocked = pond.stockingQuantity && pond.stockingQuantity > 0 ? pond.stockingQuantity : null
  const totalDead = mortalityLogs.reduce((sum, m) => sum + Number(m.quantity || 0), 0)

  let estimatedAliveCount: number | null = null
  let survivalRatePct: number | null = null
  let estimatedBiomassKg: number | null = null

  if (stocked) {
    // Nếu chưa ghi hao hụt thủ công, khấu hao tự nhiên nhẹ 0.08%/ngày nuôi để thực tế
    const naturalLoss = totalDead > 0 ? totalDead : Math.round(stocked * Math.min(0.15, doc * 0.0008))
    estimatedAliveCount = Math.max(0, stocked - naturalLoss)
    survivalRatePct = Number(((estimatedAliveCount / stocked) * 100).toFixed(1))
    estimatedBiomassKg = Math.round((estimatedAliveCount * estimatedAvgWeightGram) / 1000)
  }

  // 3. Hệ số khẩu phần thức ăn cơ bản (% sinh khối/ngày giảm dần khi cá/tôm lớn)
  const baseFeedRate = isShrimp
    ? doc < 30
      ? 0.055
      : doc < 60
      ? 0.038
      : 0.026
    : doc < 45
    ? 0.045
    : doc < 90
    ? 0.03
    : 0.02

  // 4. Hiệu chỉnh khẩu phần thông minh dựa trên DO & Nhiệt độ từ cảm biến IoT
  let multiplier = 1.0
  let feedAdjustmentStatus: SmartPondAdvice['feedAdjustmentStatus'] = 'optimal'
  let feedAdjustmentReason =
    'Oxy hòa tan & nhiệt độ nước ổn định — Cho ăn 100% định mức tiêu chuẩn.'

  if (latestWater) {
    const doVal = latestWater.dissolvedOxygen
    const tempVal = latestWater.temperature
    const phVal = latestWater.ph
    const doMin = pond.doMin ?? pond.species?.doMin ?? 4.0

    if (doVal < Math.min(3.2, doMin - 0.5)) {
      multiplier = 0
      feedAdjustmentStatus = 'stop'
      feedAdjustmentReason = `CẢNH BÁO OXY THẤP (DO = ${doVal.toFixed(
        2
      )} mg/L): Tạm ngưng cho ăn ngay & bật tối đa quạt nước/sục khí để tránh ngạt!`
    } else if (doVal < doMin + 0.3) {
      multiplier = 0.5
      feedAdjustmentStatus = 'reduce'
      feedAdjustmentReason = `Oxy hòa tan hơi thấp (DO = ${doVal.toFixed(
        2
      )} mg/L): Khuyến nghị giảm 50% lượng thức ăn và tăng cường quạt nước.`
    } else if (tempVal > 33.5 || tempVal < 23.0) {
      multiplier = 0.65
      feedAdjustmentStatus = 'reduce'
      feedAdjustmentReason = `Nhiệt độ nước (${tempVal.toFixed(
        1
      )}°C) ngoài vùng bắt mồi tối ưu: Khuyến nghị giảm 35% lượng thức ăn tránh dư thừa ô nhiễm đáy.`
    } else if (phVal < 6.8 || phVal > 8.9) {
      multiplier = 0.7
      feedAdjustmentStatus = 'reduce'
      feedAdjustmentReason = `Độ pH (${phVal.toFixed(
        2
      )}) dao động mạnh: Giảm 30% khẩu phần ăn để hạn chế khí độc NH3.`
    }
  } else {
    feedAdjustmentReason =
      'Chưa có mẫu đo IoT mới trong ngày — Tạm tính theo định mức tiêu chuẩn của ngày nuôi.'
  }

  const recommendedDailyFeedKg =
    estimatedBiomassKg != null
      ? Number((estimatedBiomassKg * baseFeedRate * multiplier).toFixed(1))
      : null

  const sessionSplitKg =
    recommendedDailyFeedKg != null
      ? {
          morning: Number((recommendedDailyFeedKg * 0.35).toFixed(1)),
          afternoon: Number((recommendedDailyFeedKg * 0.35).toFixed(1)),
          evening: Number((recommendedDailyFeedKg * 0.3).toFixed(1)),
        }
      : null

  // 5. Đếm ngược thời gian ngưng thuốc kháng sinh trước thu hoạch
  const today = new Date()
  let maxDaysRemaining = 0
  let blockingMedName: string | null = null

  for (const tr of treatments) {
    const medNorm = normalize(tr.medicineName)
    const matched = medicines.find((m) => {
      const nm = normalize(m.name)
      return nm && (nm === medNorm || nm.includes(medNorm) || medNorm.includes(nm))
    })

    const isAntibiotic =
      matched?.type === 'antibiotic' ||
      /khang sinh|oxy|enro|amox|cipro|doxy|florfenicol|sulfa/i.test(medNorm)

    const withdrawalDays =
      matched?.withdrawalPeriod != null
        ? Number(matched.withdrawalPeriod)
        : isAntibiotic
        ? 14
        : 0

    if (withdrawalDays > 0) {
      const refEnd = tr.endDate ? new Date(tr.endDate) : new Date(tr.startDate)
      const elapsed = differenceInCalendarDays(today, refEnd)
      const remaining = withdrawalDays - elapsed
      if (remaining > maxDaysRemaining) {
        maxDaysRemaining = remaining
        blockingMedName = tr.medicineName
      }
    }
  }

  const harvestSafety =
    maxDaysRemaining > 0
      ? {
          safeToHarvest: false,
          daysRemaining: maxDaysRemaining,
          lastMedicineName: blockingMedName,
          verdict: `Chưa được thu hoạch: Cần chờ thêm ${maxDaysRemaining} ngày ngưng thuốc (${blockingMedName}) để không tồn dư kháng sinh.`,
        }
      : {
          safeToHarvest: true,
          daysRemaining: 0,
          lastMedicineName: null,
          verdict:
            'An toàn sinh học: Đủ điều kiện kéo lưới thu hoạch & xuất bán cho Nhà hàng / Nhà máy ngay hôm nay.',
        }

  return {
    estimatedAliveCount,
    survivalRatePct,
    estimatedAvgWeightGram,
    estimatedSizePerKg,
    estimatedBiomassKg,
    recommendedDailyFeedKg,
    feedAdjustmentStatus,
    feedAdjustmentReason,
    sessionSplitKg,
    harvestSafety,
  }
}
