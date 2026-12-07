export type TraceWaterQualitySummary = {
  reading_count: number
  source: 'iot' | 'manual' | 'combined' | 'none'
  avg_ph: number | null
  avg_do: number | null
  avg_temperature: number | null
  avg_salinity: number | null
  thresholds: {
    ph_min: number
    ph_max: number
    do_min: number
    temp_min: number
    temp_max: number
  }
  is_within_standard: boolean | null
  last_measured_at: string | null
}

export type TraceBiosecuritySummary = {
  antibiotic_free: boolean
  treatment_count: number
  withdrawal_compliant: boolean
  days_since_last_treatment: number | null
  required_withdrawal_days: number | null
  summary: string
}

export type TraceRestaurantDeliveryInfo = {
  order_code: string
  restaurant_name: string
  delivery_address: string
  transport_mode: 'oxygen_tank' | 'ice_chilled'
  order_status: string
  vehicle_plate?: string | null
  driver_name?: string | null
  driver_phone?: string | null
  delivered_at?: string | null
  receiver_confirmed_by?: string | null
  receiver_condition_note?: string | null
}

export type PublicBatchTrace = {
  id: string
  batch_code: string
  status: string
  species: string
  scientific_name?: string | null
  weight_kg: number
  average_size?: number | null // con/kg
  avg_weight_gram?: number | null // g/con
  quality_notes?: string | null
  harvest_date: string
  stocking_date?: string | null
  culture_days?: number | null
  feed_types?: string[]
  farms?: {
    name?: string | null
    address?: string | null
    phone?: string | null
    manager?: string | null
  } | null
  ponds?: {
    code?: string | null
    name?: string | null
    area_m2?: number | null
  } | null
  water_quality?: TraceWaterQualitySummary | null
  biosecurity?: TraceBiosecuritySummary | null
  restaurant_delivery?: TraceRestaurantDeliveryInfo | null
  batch_timeline?: Array<{
    id: string
    stage: string
    location?: string | null
    note?: string | null
    created_at: string
  }>
  batch_certificates?: Array<{
    id: string
    cert_type?: string | null
    issued_by?: string | null
    issued_date?: string | null
    file_url?: string | null
  }>
}

export function extractBatchCode(input: string): string {
  const raw = input.trim()
  if (!raw) return ''

  try {
    const url = new URL(raw)
    const codeFromQuery = url.searchParams.get('code') || url.searchParams.get('batch')
    if (codeFromQuery?.trim()) return codeFromQuery.trim()

    const traceIndex = url.pathname.toLowerCase().indexOf('/trace/')
    if (traceIndex >= 0) {
      const codeFromPath = decodeURIComponent(
        url.pathname.slice(traceIndex + '/trace/'.length)
      ).replace(/^\/+|\/+$/g, '')
      if (codeFromPath) return codeFromPath
    }
  } catch {
    // Not a URL, keep parsing as plain text.
  }

  const normalized = raw.replace(/^\/+|\/+$/g, '')
  const traceMatch = normalized.match(/(?:^|\/)trace\/([^/?#]+)/i)
  if (traceMatch?.[1]) return decodeURIComponent(traceMatch[1]).trim()
  return decodeURIComponent(normalized).split(/[?#]/)[0].trim()
}

export function buildBatchCodeCandidates(input: string): string[] {
  const code = extractBatchCode(input).toUpperCase()
  if (!code) return []

  const candidates = new Set<string>([code])
  if (code.startsWith('ST-')) candidates.add(`TS-${code.slice(3)}`)
  if (code.startsWith('TS-')) candidates.add(`ST-${code.slice(3)}`)
  return [...candidates]
}

export async function fetchPublicBatchTrace(batchCode: string): Promise<PublicBatchTrace | null> {
  const normalizedCode = extractBatchCode(batchCode)
  if (!normalizedCode) return null

  const response = await fetch(`/api/trace/${encodeURIComponent(normalizedCode)}`, {
    method: 'GET',
    cache: 'no-store',
  })

  if (response.status === 404) {
    return null
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch batch trace (${response.status})`)
  }

  const payload = await response.json()
  return (payload?.data as PublicBatchTrace) ?? null
}
