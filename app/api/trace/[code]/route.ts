import { NextResponse } from 'next/server'
import { metric } from '@vercel/functions'
import { differenceInCalendarDays } from 'date-fns'
import { supabaseServer } from '@/lib/supabase-server'
import { RestaurantOrderStore } from '@/lib/restaurant-order-store'
import {
  buildBatchCodeCandidates,
  type PublicBatchTrace,
  type TraceBiosecuritySummary,
  type TraceWaterQualitySummary,
} from '@/services/trace.service'

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(val * factor) / factor
}

function normalizeText(input?: string | null): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function parseDateSafe(value?: string | null): Date | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const startedAt = performance.now()

  try {
    const { code } = await context.params
    const candidates = buildBatchCodeCandidates(decodeURIComponent(code || ''))

    if (candidates.length === 0) {
      metric('trace.lookup', 1, { outcome: 'not_found' })
      return NextResponse.json({ error: 'Invalid batch code' }, { status: 404 })
    }

    // Chỉ truy vấn đúng các cột cần thiết; KHÔNG lấy unit_price, customer_name, delivery_date
    const { data: batch, error: batchError } = await supabaseServer
      .from('batches')
      .select(`
        id,
        batch_code,
        status,
        created_at,
        harvest_id,
        user_id,
        batch_timeline(id, stage, location, note, created_at),
        batch_certificates(id, cert_type, issued_by, issued_date, file_url, created_at)
      `)
      .in('batch_code', candidates)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (batchError || !batch || !batch.harvest_id) {
      metric('trace.lookup', 1, { outcome: 'not_found' })
      return NextResponse.json({ error: 'Batch not found' }, { status: 404 })
    }

    // Chỉ lấy thông tin quy cách thương phẩm; KHÔNG lấy fcr, survival_rate, stocking_quantity
    const { data: harvest, error: harvestError } = await supabaseServer
      .from('harvests')
      .select(`
        id,
        pond_id,
        harvest_date,
        total_weight,
        average_size,
        quality_notes,
        ponds(
          id,
          farm_id,
          code,
          name,
          area,
          stocking_date,
          culture_start_date,
          ph_min,
          ph_max,
          do_min,
          temp_min,
          temp_max,
          species(
            name,
            scientific_name,
            ph_min,
            ph_max,
            do_min,
            temp_min,
            temp_max
          )
        )
      `)
      .eq('id', batch.harvest_id)
      .maybeSingle()

    if (harvestError || !harvest) {
      metric('trace.lookup', 1, { outcome: 'not_found' })
      return NextResponse.json({ error: 'Harvest data not found' }, { status: 404 })
    }

    const pond = (harvest as any).ponds ?? null
    const pondId = (pond?.id || harvest.pond_id) as string | null
    const speciesObj = pond?.species ?? null
    const farmId = pond?.farm_id as string | null | undefined
    const ownerUserId = batch.user_id as string | null | undefined

    const stockingRaw = (pond?.culture_start_date || pond?.stocking_date || null) as string | null
    const stockingDateObj = parseDateSafe(stockingRaw)
    const harvestDateObj = parseDateSafe(harvest.harvest_date)

    // Chạy song song các truy vấn bổ trợ (async-parallel) để phản hồi cực nhanh trên 4G tại bờ ao
    const [farm, iotReadingsRes, manualWaterRes, treatmentsRes, medicinesRes, feedLogsRes] =
      await Promise.all([
        (async () => {
          if (farmId) {
            const byId = await supabaseServer
              .from('farms')
              .select('name, address, phone, manager')
              .eq('id', farmId)
              .maybeSingle()
            if (!byId.error && byId.data) return byId.data
          }
          if (ownerUserId) {
            const byUser = await supabaseServer
              .from('farms')
              .select('name, address, phone, manager')
              .eq('user_id', ownerUserId)
              .maybeSingle()
            if (!byUser.error && byUser.data) return byUser.data
          }
          const fallback = await supabaseServer
            .from('farms')
            .select('name, address, phone, manager')
            .limit(1)
            .maybeSingle()
          return !fallback.error && fallback.data ? fallback.data : null
        })(),
        pondId
          ? supabaseServer
              .from('sensor_readings')
              .select('ph, dissolved_oxygen, temperature, salinity, measured_at, quality_flag')
              .eq('pond_id', pondId)
              .neq('quality_flag', 'error')
              .order('measured_at', { ascending: false })
              .limit(150)
          : Promise.resolve({ data: [], error: null }),
        pondId
          ? supabaseServer
              .from('water_parameters')
              .select('ph, dissolved_oxygen, temperature, salinity, measured_at')
              .eq('pond_id', pondId)
              .order('measured_at', { ascending: false })
              .limit(60)
          : Promise.resolve({ data: [], error: null }),
        pondId
          ? supabaseServer
              .from('treatments')
              .select('medicine_name, start_date, end_date')
              .eq('pond_id', pondId)
              .order('start_date', { ascending: false })
          : Promise.resolve({ data: [], error: null }),
        supabaseServer
          .from('medicines')
          .select('name, type, withdrawal_period'),
        pondId
          ? supabaseServer
              .from('feeding_logs')
              .select('feed_type, logged_at')
              .eq('pond_id', pondId)
              .order('logged_at', { ascending: false })
              .limit(100)
          : Promise.resolve({ data: [], error: null }),
      ])

    // 1. Tính số ngày nuôi (DOC) tính đến ngày thu hoạch
    let cultureDays: number | null = null
    if (stockingDateObj && harvestDateObj) {
      const diff = differenceInCalendarDays(harvestDateObj, stockingDateObj)
      cultureDays = diff >= 0 ? diff + 1 : null
    }

    // 2. Quy cách kích cỡ thương phẩm (con/kg & g/con)
    const averageSize =
      harvest.average_size != null && Number(harvest.average_size) > 0
        ? Number(harvest.average_size)
        : null
    const avgWeightGram =
      averageSize && averageSize > 0 ? roundTo(1000 / averageSize, 1) : null

    // 3. Danh sách loại thức ăn đã sử dụng (không lộ khối lượng hay chi phí)
    const feedTypesSet = new Set<string>()
    for (const row of feedLogsRes.data || []) {
      const name = String((row as any).feed_type || '').trim()
      if (name) feedTypesSet.add(name)
      if (feedTypesSet.size >= 5) break
    }
    const feedTypes = [...feedTypesSet]

    // 4. Tổng hợp chất lượng môi trường nước từ IoT & Nhật ký
    const thresholds = {
      ph_min: Number(pond?.ph_min ?? speciesObj?.ph_min ?? 7.0),
      ph_max: Number(pond?.ph_max ?? speciesObj?.ph_max ?? 8.5),
      do_min: Number(pond?.do_min ?? speciesObj?.do_min ?? 4.0),
      temp_min: Number(pond?.temp_min ?? speciesObj?.temp_min ?? 25.0),
      temp_max: Number(pond?.temp_max ?? speciesObj?.temp_max ?? 33.0),
    }

    const allIot = (iotReadingsRes.data || []) as Array<{
      ph: number
      dissolved_oxygen: number
      temperature: number
      salinity: number
      measured_at: string
    }>
    const harvestEndMs = harvestDateObj ? harvestDateObj.getTime() + 86_400_000 : null
    const stockingStartMs = stockingDateObj ? stockingDateObj.getTime() - 86_400_000 : null

    const cycleIot = allIot.filter((r) => {
      const t = parseDateSafe(r.measured_at)?.getTime()
      if (!t) return false
      if (stockingStartMs && t < stockingStartMs) return false
      if (harvestEndMs && t > harvestEndMs) return false
      return true
    })
    const effectiveIot = cycleIot.length > 0 ? cycleIot : allIot
    const manualWater = (manualWaterRes.data || []) as Array<{
      ph: number
      dissolved_oxygen: number
      temperature: number
      salinity: number
      measured_at: string
    }>

    const combinedSamples = [...effectiveIot, ...manualWater]
    let waterQuality: TraceWaterQualitySummary
    if (combinedSamples.length === 0) {
      waterQuality = {
        reading_count: 0,
        source: 'none',
        avg_ph: null,
        avg_do: null,
        avg_temperature: null,
        avg_salinity: null,
        thresholds,
        is_within_standard: null,
        last_measured_at: null,
      }
    } else {
      const n = combinedSamples.length
      const avgPh = roundTo(
        combinedSamples.reduce((s, r) => s + Number(r.ph || 0), 0) / n,
        2
      )
      const avgDo = roundTo(
        combinedSamples.reduce((s, r) => s + Number(r.dissolved_oxygen || 0), 0) / n,
        2
      )
      const avgTemp = roundTo(
        combinedSamples.reduce((s, r) => s + Number(r.temperature || 0), 0) / n,
        1
      )
      const avgSalinity = roundTo(
        combinedSamples.reduce((s, r) => s + Number(r.salinity || 0), 0) / n,
        1
      )

      const withinStandard =
        avgPh >= thresholds.ph_min &&
        avgPh <= thresholds.ph_max &&
        avgDo >= thresholds.do_min &&
        avgTemp >= thresholds.temp_min &&
        avgTemp <= thresholds.temp_max

      const source: TraceWaterQualitySummary['source'] =
        effectiveIot.length > 0 && manualWater.length > 0
          ? 'combined'
          : effectiveIot.length > 0
          ? 'iot'
          : 'manual'

      const latestTimestamp = combinedSamples
        .map((r) => r.measured_at)
        .filter(Boolean)
        .sort()
        .at(-1) ?? null

      waterQuality = {
        reading_count: n,
        source,
        avg_ph: avgPh,
        avg_do: avgDo,
        avg_temperature: avgTemp,
        avg_salinity: avgSalinity,
        thresholds,
        is_within_standard: withinStandard,
        last_measured_at: latestTimestamp,
      }
    }

    // 5. Đánh giá an toàn sinh học & thời gian ngưng thuốc/kháng sinh
    const medicineList = (medicinesRes.data || []) as Array<{
      name: string
      type: string
      withdrawal_period: number | null
    }>
    const cycleTreatments = ((treatmentsRes.data || []) as Array<{
      medicine_name: string
      start_date: string
      end_date: string | null
    }>).filter((tr) => {
      const start = parseDateSafe(tr.start_date)
      if (!start) return false
      if (stockingDateObj && start.getTime() < stockingDateObj.getTime() - 86_400_000) {
        return false
      }
      if (harvestDateObj && start.getTime() > harvestDateObj.getTime() + 86_400_000) {
        return false
      }
      return true
    })

    let biosecurity: TraceBiosecuritySummary
    if (cycleTreatments.length === 0) {
      biosecurity = {
        antibiotic_free: true,
        treatment_count: 0,
        withdrawal_compliant: true,
        days_since_last_treatment: null,
        required_withdrawal_days: null,
        summary: 'Không sử dụng kháng sinh trong suốt vụ nuôi · Đạt chuẩn thu hoạch an toàn',
      }
    } else {
      let usedAntibiotic = false
      let withdrawalCompliant = true
      let minDaysSinceLast: number | null = null
      let maxRequiredDays: number | null = null

      for (const tr of cycleTreatments) {
        const normMed = normalizeText(tr.medicine_name)
        const matchedMed = medicineList.find((m) => {
          const nm = normalizeText(m.name)
          return nm && (nm === normMed || nm.includes(normMed) || normMed.includes(nm))
        })

        const isAntibiotic =
          matchedMed?.type === 'antibiotic' ||
          /khang sinh|oxy|enro|amox|cipro|doxy|florfenicol|sulfa/i.test(normMed)

        if (isAntibiotic) usedAntibiotic = true

        const requiredDays =
          matchedMed?.withdrawal_period != null
            ? Number(matchedMed.withdrawal_period)
            : isAntibiotic
            ? 14
            : 0

        const endRef = parseDateSafe(tr.end_date || tr.start_date)
        if (endRef && harvestDateObj) {
          const daysElapsed = Math.max(0, differenceInCalendarDays(harvestDateObj, endRef))
          if (minDaysSinceLast === null || daysElapsed < minDaysSinceLast) {
            minDaysSinceLast = daysElapsed
          }
          if (requiredDays > 0) {
            maxRequiredDays = Math.max(maxRequiredDays ?? 0, requiredDays)
            if (daysElapsed < requiredDays) {
              withdrawalCompliant = false
            }
          }
        }
      }

      const summary = !usedAntibiotic
        ? 'Chỉ sử dụng chế phẩm sinh học / vitamin · Không dùng kháng sinh'
        : withdrawalCompliant
        ? `Đạt thời gian ngưng thuốc an toàn trước thu hoạch (${minDaysSinceLast ?? 0} ngày)`
        : `Lưu ý: Mới ngưng thuốc ${minDaysSinceLast ?? 0}/${maxRequiredDays ?? 14} ngày trước thu hoạch`

      biosecurity = {
        antibiotic_free: !usedAntibiotic,
        treatment_count: cycleTreatments.length,
        withdrawal_compliant: withdrawalCompliant,
        days_since_last_treatment: minDaysSinceLast,
        required_withdrawal_days: maxRequiredDays,
        summary,
      }
    }

    // Sắp xếp hành trình theo trình tự thời gian tăng dần
    const sortedTimeline = [...((batch as any).batch_timeline || [])].sort(
      (a, b) =>
        new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
    )

    // Kiểm tra đơn vận chuyển B2B Nhà hàng gắn với mã lô này (nếu có)
    const linkedOrder = await RestaurantOrderStore.findByBatchCode(batch.batch_code).catch(
      () => null
    )

    let effectiveStatus = batch.status || 'pending'
    if (linkedOrder?.status === 'completed') {
      effectiveStatus = 'delivered'
      const hasDeliveredStage = sortedTimeline.some((t) => t.stage === 'Giao hàng')
      if (!hasDeliveredStage) {
        sortedTimeline.push({
          id: `ro-delivered-${linkedOrder.id}`,
          stage: 'Giao hàng',
          location: `${linkedOrder.restaurant_name} — ${linkedOrder.delivery_address}`,
          note: `${
            linkedOrder.receiver_condition_note || 'Nhà hàng xác nhận đã nhận hàng đạt chuẩn'
          }${
            linkedOrder.receiver_confirmed_by
              ? ` (Người nhận: ${linkedOrder.receiver_confirmed_by})`
              : ''
          }`,
          created_at: linkedOrder.delivered_at || new Date().toISOString(),
        })
      }
    } else if (linkedOrder?.status === 'delivering' && effectiveStatus === 'pending') {
      effectiveStatus = 'shipped'
    }

    const sortedCertificates = [...((batch as any).batch_certificates || [])].sort(
      (a, b) =>
        new Date(b.issued_date || b.created_at || 0).getTime() -
        new Date(a.issued_date || a.created_at || 0).getTime()
    )

    // Payload trả về đã loại bỏ hoàn toàn unit_price, customer_name, fcr, survival_rate, user_id
    const safeTrace: PublicBatchTrace = {
      id: batch.id,
      batch_code: batch.batch_code,
      status: effectiveStatus,
      species: speciesObj?.name ?? '-',
      scientific_name: speciesObj?.scientific_name ?? null,
      weight_kg: Number(harvest.total_weight ?? 0),
      average_size: averageSize,
      avg_weight_gram: avgWeightGram,
      quality_notes: harvest.quality_notes?.trim() ? harvest.quality_notes.trim() : null,
      harvest_date: String(harvest.harvest_date ?? ''),
      stocking_date: stockingRaw,
      culture_days: cultureDays,
      feed_types: feedTypes,
      farms: farm
        ? {
            name: farm.name ?? null,
            address: farm.address ?? null,
            phone: farm.phone ?? null,
            manager: farm.manager ?? null,
          }
        : null,
      ponds: pond
        ? {
            code: pond.code ?? null,
            name: pond.name ?? null,
            area_m2: pond.area != null ? Number(pond.area) : null,
          }
        : null,
      water_quality: waterQuality,
      biosecurity,
      restaurant_delivery: linkedOrder
        ? {
            order_code: linkedOrder.order_code,
            restaurant_name: linkedOrder.restaurant_name,
            delivery_address: linkedOrder.delivery_address,
            transport_mode: linkedOrder.transport_mode,
            order_status: linkedOrder.status,
            vehicle_plate: linkedOrder.vehicle_plate,
            driver_name: linkedOrder.driver_name,
            driver_phone: linkedOrder.driver_phone,
            delivered_at: linkedOrder.delivered_at,
            receiver_confirmed_by: linkedOrder.receiver_confirmed_by,
            receiver_condition_note: linkedOrder.receiver_condition_note,
          }
        : null,
      batch_timeline: sortedTimeline,
      batch_certificates: sortedCertificates,
    }

    metric('trace.lookup', 1, { outcome: 'found' })
    return NextResponse.json({ data: safeTrace })
  } catch (error: any) {
    metric('trace.lookup', 1, { outcome: 'error' })
    console.error('[GET /api/trace/[code]] Error:', error)
    return NextResponse.json(
      { error: 'Failed to load batch trace' },
      { status: 500 }
    )
  } finally {
    metric('trace.duration_ms', performance.now() - startedAt)
  }
}
