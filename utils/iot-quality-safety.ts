import type { FishBehaviorStatus, SafetyVerdict } from '@/models/types'

// ============================================================================
// 1. ĐÁNH GIÁ AN TOÀN RÒ ĐIỆN DƯỚI NƯỚC & ẢNH HƯỞNG ĐẾN CÁ/TÔM
// ============================================================================
export interface ElectricalSafetyInput {
  strayVoltageAcMv?: number | null // Điện áp rò AC giữa nước ao và cọc đất (mV)
  strayVoltageDcMv?: number | null // Điện áp rò DC giữa các đầu đo / đất (mV)
  insulationMohm?: number | null   // Điện trở cách điện cáp/hộp (MΩ)
  rcd30maOk: boolean               // Đã qua CB chống giật RCD/ELCB ≤ 30mA cho thiết bị 220V
  crossProbeOk: boolean            // Không nhảy số pH khi bật đầu đo EC hoặc quạt nước
  fishBehavior: FishBehaviorStatus // Hành vi cá trong thử nghiệm xô 24h / quanh phao đo
}

export interface ElectricalSafetyAssessment {
  verdict: SafetyVerdict
  title: string
  reasons: string[]
  actions: string[]
}

export function evaluateElectricalSafety(
  input: ElectricalSafetyInput
): ElectricalSafetyAssessment {
  const reasons: string[] = []
  const actions: string[] = []
  let verdict: SafetyVerdict = 'safe'

  const escalate = (next: SafetyVerdict) => {
    const rank = { safe: 0, warning: 1, danger: 2 }
    if (rank[next] > rank[verdict]) verdict = next
  }

  // 1) Kiểm tra rò điện xoay chiều AC (nguy hiểm nhất từ nguồn 220V / quạt nước / máy bơm)
  if (input.strayVoltageAcMv != null && Number.isFinite(input.strayVoltageAcMv)) {
    const ac = Math.abs(input.strayVoltageAcMv)
    if (ac >= 2000) {
      escalate('danger')
      reasons.push(
        `Điện áp rò AC cao nguy hiểm (${ac.toFixed(0)} mV ≥ 2.000 mV): có nguy cơ rò lưới 220V từ máy sục khí, bơm chìm hoặc adapter không cách ly.`
      )
      actions.push(
        'NGẮT NGAY nguồn 220V của quạt nước/máy bơm/adapter quanh ao, kiểm tra mối nối cáp ngầm và tiếp địa trước khi thả người hoặc thiết bị xuống ao.'
      )
    } else if (ac >= 500) {
      escalate('warning')
      reasons.push(
        `Phát hiện điện áp cảm ứng / rò nhẹ AC (${ac.toFixed(0)} mV): cá có thể bị stress mãn tính, giảm ăn hoặc né khu vực phao đo.`
      )
      actions.push(
        'Đo so sánh khi TẮT vs BẬT từng quạt nước/máy bơm để khoanh vùng thiết bị rò; bổ sung cọc tiếp địa riêng trên bờ.'
      )
    }
  }

  // 2) Kiểm tra rò điện một chiều DC / vòng lặp mass giữa các đầu đo 3.3–5V
  if (input.strayVoltageDcMv != null && Number.isFinite(input.strayVoltageDcMv)) {
    const dc = Math.abs(input.strayVoltageDcMv)
    if (dc >= 1000) {
      escalate('danger')
      reasons.push(
        `Dòng rò DC lớn (${dc.toFixed(0)} mV): gây điện phân nước, ăn mòn nhanh điện cực kim loại, giải phóng ion kim loại và làm sai lệch hoàn toàn pH/DO.`
      )
      actions.push(
        'Kiểm tra xem vỏ hộp/dây nguồn 12V DC có bị vào nước chạm nước ao hay không; thay thế đầu nối chống nước IP68.'
      )
    } else if (dc >= 150) {
      escalate('warning')
      reasons.push(
        `Chênh thế DC (${dc.toFixed(0)} mV): dấu hiệu vòng lặp đất (ground loop) giữa đầu pH, DO và EC dùng chung mass.`
      )
      actions.push(
        'Dùng mạch cách ly quang/nguồn cách ly (Galvanic Isolator) cho từng đầu đo hoặc bật nguồn đo tuần tự (sequential power gating).'
      )
    }
  }

  // 3) Điện trở cách điện cáp & hộp
  if (input.insulationMohm != null && Number.isFinite(input.insulationMohm)) {
    if (input.insulationMohm < 2) {
      escalate('danger')
      reasons.push(
        `Điện trở cách điện quá thấp (${input.insulationMohm.toFixed(1)} MΩ < 2 MΩ): cáp hoặc hộp nối đã ẩm/thấm nước.`
      )
      actions.push('Thay cáp hoặc bọc lại ống co nhiệt có keo chống nước trước khi vận hành.')
    } else if (input.insulationMohm < 10) {
      escalate('warning')
      reasons.push(
        `Cách điện suy giảm (${input.insulationMohm.toFixed(1)} MΩ < 10 MΩ): cần theo dõi sát trong mùa mưa.`
      )
      actions.push('Bổ sung gói hút ẩm Silica Gel trong hộp IP67 trên bờ và siết lại ốc siết cáp PG7/PG9.')
    }
  }

  // 4) CB chống giật RCD/ELCB 30mA
  if (!input.rcd30maOk) {
    escalate('danger')
    reasons.push('Hệ thống điện 220V bờ ao chưa có hoặc chưa test CB chống giật (RCD/ELCB ≤ 30mA).')
    actions.push('Bắt buộc lắp CB chống dòng rò 30mA cho toàn bộ tủ điện quạt nước/bơm và chỉ dùng nguồn SELV 12V DC (pin + mặt trời) ra phao.')
  }

  // 5) Nhiễu chéo pH/EC
  if (!input.crossProbeOk) {
    escalate('warning')
    reasons.push('Số đo pH bị nhảy khi bật đầu đo độ mặn (EC) hoặc khi bật quạt nước (nhiễu vòng lặp đất qua nước).')
    actions.push('Bổ sung module cách ly nguồn DC-DC + I2C/UART isolator cho mạch pH và đọc tuần tự từng cảm biến trong firmware.')
  }

  // 6) Quan sát sinh học trực tiếp trên cá/tôm (24h bucket test / hiện trường)
  if (input.fishBehavior === 'erratic') {
    escalate('danger')
    reasons.push('Cá có biểu hiện giật mình, bơi loạn hoặc co giật khi bật thiết bị — dấu hiệu xung điện rò trực tiếp.')
    actions.push('Rút thiết bị khỏi ao ngay lập tức và kiểm tra rò điện bằng đồng hồ vạn năng.')
  } else if (input.fishBehavior === 'avoiding_probe' || input.fishBehavior === 'surface_gasping') {
    escalate('warning')
    reasons.push(
      input.fishBehavior === 'avoiding_probe'
        ? 'Cá né tránh khu vực quanh đầu đo (có thể do từ trường/dòng rò nhỏ hoặc rò hóa chất điện phân).'
        : 'Cá nổi đầu (kiểm tra ngay oxy hòa tan DO vùng đáy/góc ao bằng máy đo tay đối chứng).'
    )
    actions.push('Đối chiếu DO bằng máy cầm tay tại vị trí cá nổi đầu và kiểm tra lại điện áp DC rò.')
  }

  if (reasons.length === 0) {
    reasons.push(
      'Đầu đo cảm biến chạy điện áp SELV rất thấp (pH thụ động vài trăm mV, DO/EC 3.3–5V cách ly), không phát hiện dòng rò AC/DC và cá bơi hoàn toàn bình thường.'
    )
    actions.push('Đủ điều kiện vận hành an toàn dưới ao; duy trì kiểm tra rò điện & vệ sinh rong rêu mỗi 2–4 tuần.')
  }

  const title =
    verdict === 'safe'
      ? 'An toàn cho cá & người vận hành'
      : verdict === 'warning'
      ? 'Cảnh báo: Có nhiễu vòng lặp đất / rò nhẹ cần xử lý'
      : 'NGUY HIỂM: Phát hiện nguy cơ rò điện — Cần ngắt kiểm tra ngay!'

  return { verdict, title, reasons, actions }
}

// ============================================================================
// 2. TÍNH TOÁN DIỆN TÍCH ĐẠI DIỆN (M² / THIẾT BỊ) & VỊ TRÍ ĐẶT TRẠM ĐO
// ============================================================================
export type AerationLevel = 'high' | 'medium' | 'low'
export type PondShape = 'compact' | 'elongated' | 'irregular'

export interface PondCoverageInput {
  areaM2: number
  aeration: AerationLevel
  shape: PondShape
  depthCm?: number
  intensiveStocking?: boolean
}

export interface StationPlacement {
  stationIndex: number
  role: string
  location: string
  depthNote: string
}

export interface PondCoverageResult {
  recommendedStations: number
  effectiveM2PerStation: number
  maxRepresentativeM2PerProbe: number
  limitingParameter: string
  placements: StationPlacement[]
  surveyWarning: string
}

export function calculatePondCoverage(input: PondCoverageInput): PondCoverageResult {
  const area = Math.max(100, Number(input.areaM2) || 1000)
  const depth = Math.max(60, Number(input.depthCm) || 130)

  // Diện tích đại diện tối đa của 1 trạm phụ thuộc vào độ khuấy trộn dòng chảy (DO phân bố không đều nhất)
  let baseCoverageM2 =
    input.aeration === 'high' ? 2500 : input.aeration === 'medium' ? 1500 : 800

  if (input.shape === 'elongated') baseCoverageM2 *= 0.75 // Ao dài hẹp dễ có góc chết cuối dòng
  if (input.shape === 'irregular') baseCoverageM2 *= 0.7  // Ao nhiều eo ngách
  if (input.intensiveStocking) baseCoverageM2 *= 0.8      // Nuôi siêu thâm canh tiêu thụ oxy cực nhanh ban đêm

  const maxRepM2 = Math.max(500, Math.round(baseCoverageM2 / 50) * 50)
  let stations = Math.max(1, Math.ceil(area / maxRepM2))

  // Nếu ao sâu >= 180cm và ít quạt đảo đáy, cần thêm điểm đo tầng đáy chống phân tầng nhiệt/DO
  if (depth >= 180 && input.aeration === 'low' && stations < 2) {
    stations = 2
  }

  const probeDepthCm = Math.max(30, Math.min(depth - 25, Math.round((depth * 2) / 3)))
  const placements: StationPlacement[] = [
    {
      stationIndex: 1,
      role: 'Trạm chính — Vùng rủi ro thiếu Oxy nhất (Worst-case DO)',
      location:
        'Góc cuối gió hoặc góc xa cánh quạt nước / cống cấp nhất (cách bờ 2–3m, tuyệt đối không đặt sát quạt nước vì số DO sẽ cao giả).',
      depthNote: `Độ sâu ~${probeDepthCm} cm (khoảng 2/3 cột nước, cách bùn đáy ít nhất 25–30 cm).`,
    },
  ]

  if (stations >= 2) {
    placements.push({
      stationIndex: 2,
      role: 'Trạm đối chứng dòng chảy / Giữa ao hoặc rốn ao',
      location:
        input.shape === 'elongated'
          ? 'Đầu đối diện của ao dài (cách cống xả 3–5m) để phát hiện chênh lệch DO hai đầu ao.'
          : 'Khu vực trung tâm vòng xoáy gom chất thải (cách rốn bùn 3–4m) nơi vi sinh tiêu thụ nhiều oxy lúc 3–5h sáng.',
      depthNote: `Độ sâu ~${probeDepthCm} cm (hoặc cặp cảm biến tầng mặt 40 cm & tầng đáy ${Math.max(40, depth - 30)} cm nếu ao sâu).`,
    })
  }

  for (let i = 3; i <= stations; i++) {
    placements.push({
      stationIndex: i,
      role: `Trạm phân vùng #${i}`,
      location: `Phân khu thứ ${i} theo lưới ~${maxRepM2.toLocaleString('vi-VN')} m²/trạm, ưu tiên góc khuất dòng chảy.`,
      depthNote: `Độ sâu ~${probeDepthCm} cm, cách đáy ≥ 25 cm.`,
    })
  }

  return {
    recommendedStations: stations,
    effectiveM2PerStation: Math.round(area / stations),
    maxRepresentativeM2PerProbe: maxRepM2,
    limitingParameter: 'Oxy hòa tan (DO) lúc 4h–6h sáng & Phân tầng nhiệt lúc 13h–14h trưa',
    placements,
    surveyWarning:
      'Cảm biến chỉ đo tại 1 điểm vật lý (không phát sóng phủ diện tích). Hãy đo kiểm chứng bằng máy cầm tay theo lưới 500 m² lúc 5h sáng: nếu chênh lệch ΔDO giữa các góc > 0.5 mg/L hoặc ΔT > 0.5°C thì bắt buộc phải gắn thêm trạm ở góc thấp nhất.',
  }
}

export function evaluateFieldGridSurvey(doReadings: number[], tempReadings: number[]) {
  const validDo = doReadings.filter((v) => Number.isFinite(v) && v > 0)
  const validTemp = tempReadings.filter((v) => Number.isFinite(v) && v > 0)

  const doDelta =
    validDo.length >= 2 ? Math.max(...validDo) - Math.min(...validDo) : 0
  const tempDelta =
    validTemp.length >= 2 ? Math.max(...validTemp) - Math.min(...validTemp) : 0

  const singleProbeOk = doDelta <= 0.5 && tempDelta <= 0.5
  return {
    doMin: validDo.length ? Math.min(...validDo) : null,
    doMax: validDo.length ? Math.max(...validDo) : null,
    doDelta,
    tempDelta,
    singleProbeOk,
    recommendation: singleProbeOk
      ? 'Độ lệch ΔDO ≤ 0.5 mg/L và ΔT ≤ 0.5°C: Ao khuấy trộn đồng đều, 1 trạm đo đặt tại điểm có DO thấp nhất là đủ đại diện cho cả ao.'
      : `Độ lệch vượt ngưỡng (ΔDO = ${doDelta.toFixed(2)} mg/L, ΔT = ${tempDelta.toFixed(2)}°C): Nước ao phân vùng rõ rệt! Cần ít nhất 2 trạm đo (1 trạm bắt buộc đặt tại ô có DO thấp nhất = ${validDo.length ? Math.min(...validDo).toFixed(2) : '-'} mg/L) hoặc tăng cường quạt đảo nước.`,
  }
}

// ============================================================================
// 3. TỰ ĐỘNG PHÁT HIỆN DỮ LIỆU HỎNG / TRÔI ĐẦU ĐO / NHIỄU RÒ ĐIỆN (QUALITY FLAG)
// ============================================================================
export interface ReadingSample {
  ph: number
  dissolved_oxygen: number
  temperature: number
  salinity: number
  measured_at?: string
}

export interface SmartQualityResult {
  qualityFlag: 'good' | 'suspect' | 'error'
  anomalies: string[]
}

export function detectSensorQuality(
  current: ReadingSample,
  recentHistory: ReadingSample[], // từ mới nhất -> cũ hơn của CÙNG device_id
  hasOverdueCalibration = false
): SmartQualityResult {
  const anomalies: string[] = []
  let flag: 'good' | 'suspect' | 'error' = 'good'

  const setFlag = (next: 'suspect' | 'error') => {
    if (next === 'error') flag = 'error'
    else if (flag === 'good') flag = 'suspect'
  }

  // 1) Ngưỡng vật lý bất khả thi trong ao nuôi tự nhiên (lỗi đứt dây / chập ADC)
  if (
    current.ph <= 2.0 ||
    current.ph >= 12.5 ||
    current.dissolved_oxygen <= 0.05 ||
    current.dissolved_oxygen >= 22.0 ||
    current.temperature <= 5.0 ||
    current.temperature >= 45.0
  ) {
    setFlag('error')
    anomalies.push('Giá trị ngoài ngưỡng sinh học thực tế (nghi đứt cáp, khô đầu đo hoặc chập mạch ADC).')
  }

  // 2) Phát hiện nhảy số đột biến (Spike) so với mẫu gần nhất (< 30 phút) -> triệu chứng điển hình của nhiễu rò điện / vòng lặp đất khi bật quạt hoặc EC
  const prev = recentHistory[0]
  if (prev) {
    const dtMin =
      current.measured_at && prev.measured_at
        ? Math.abs(
            new Date(current.measured_at).getTime() -
              new Date(prev.measured_at).getTime()
          ) / 60000
        : 5

    if (dtMin <= 30) {
      if (Math.abs(current.ph - prev.ph) >= 1.2) {
        setFlag('suspect')
        anomalies.push(
          `pH nhảy đột biến Δ=${Math.abs(current.ph - prev.ph).toFixed(2)} trong ${dtMin.toFixed(0)} phút (kiểm tra nhiễu vòng lặp đất / rò điện từ quạt nước hoặc đầu EC).`
        )
      }
      if (Math.abs(current.temperature - prev.temperature) >= 4.0) {
        setFlag('suspect')
        anomalies.push(
          `Nhiệt độ nhảy bất thường Δ=${Math.abs(current.temperature - prev.temperature).toFixed(1)}°C.`
        )
      }
      if (Math.abs(current.dissolved_oxygen - prev.dissolved_oxygen) >= 4.5) {
        setFlag('suspect')
        anomalies.push(
          `DO nhảy đột biến Δ=${Math.abs(current.dissolved_oxygen - prev.dissolved_oxygen).toFixed(2)} mg/L (kiểm tra bọt khí bám màng hoặc nhiễu điện).`
        )
      }
    }
  }

  // 3) Phát hiện đứng số (Flatline) qua >= 3 lần gửi liên tiếp -> treo ADC / kẹt giá trị giả
  if (recentHistory.length >= 3) {
    const last3 = recentHistory.slice(0, 3)
    const samePh = last3.every((r) => Math.abs(r.ph - current.ph) < 0.0001)
    const sameDo = last3.every(
      (r) => Math.abs(r.dissolved_oxygen - current.dissolved_oxygen) < 0.0001
    )
    const sameTemp = last3.every(
      (r) => Math.abs(r.temperature - current.temperature) < 0.0001
    )
    if (samePh && sameDo && sameTemp) {
      setFlag('suspect')
      anomalies.push('Dữ liệu đứng yên hoàn toàn qua 4 chu kỳ liên tiếp (nghi treo bộ chuyển đổi cảm biến hoặc bám bùn kín đầu đo).')
    }
  }

  // 4) Quá hạn hiệu chuẩn định kỳ
  if (hasOverdueCalibration) {
    setFlag('suspect')
    anomalies.push('Đầu đo đã quá hạn hiệu chuẩn định kỳ — số liệu có thể bị trôi (drift) do bám rong rêu/lão hóa điện cực.')
  }

  return { qualityFlag: flag, anomalies }
}
