import { supabase } from '@/lib/supabase'

export type PublicBatchTrace = {
  id: string
  batch_code: string
  status: string
  species: string
  weight_kg: number
  harvest_date: string
  customer_name?: string | null
  delivery_date?: string | null
  farms?: {
    name?: string | null
    address?: string | null
    phone?: string | null
  } | null
  ponds?: {
    code?: string | null
    name?: string | null
  } | null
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

function extractBatchCode(input: string): string {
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

function buildBatchCodeCandidates(input: string): string[] {
  const code = extractBatchCode(input).toUpperCase()
  if (!code) return []

  const candidates = new Set<string>([code])
  if (code.startsWith('ST-')) candidates.add(`TS-${code.slice(3)}`)
  if (code.startsWith('TS-')) candidates.add(`ST-${code.slice(3)}`)
  return [...candidates]
}

export async function fetchPublicBatchTrace(batchCode: string): Promise<PublicBatchTrace | null> {
  const candidates = buildBatchCodeCandidates(batchCode)
  if (candidates.length === 0) return null

  const { data: batch, error } = await supabase
    .from('batches')
    .select(`
      *,
      batch_timeline(*),
      batch_certificates(*)
    `)
    .in('batch_code', candidates)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error || !batch) return null

  const harvestId = (batch as any).harvest_id as string | null | undefined
  if (!harvestId) {
    // Batch exists but is not linked to harvest data.
    return null
  }

  const { data: harvest, error: harvestError } = await supabase
    .from('harvests')
    .select('*, ponds(*, species(*))')
    .eq('id', harvestId)
    .maybeSingle()

  if (harvestError || !harvest) return null

  const pond = (harvest as any).ponds ?? null
  const speciesName = pond?.species?.name ?? '-'
  const farmId = pond?.farm_id as string | null | undefined
  const userId = (batch as any).user_id
  let farm: any = null
  if (farmId) {
    const farmRes = await supabase.from('farms').select('name, address, phone').eq('id', farmId).maybeSingle()
    if (!farmRes.error && farmRes.data) farm = farmRes.data
  }
  
  if (!farm && userId) {
    const farmRes = await supabase.from('farms').select('name, address, phone').eq('user_id', userId).maybeSingle()
    if (!farmRes.error && farmRes.data) farm = farmRes.data
  }
  
  if (!farm) {
    // Ultimate fallback for demo: just get the first farm available
    const farmRes = await supabase.from('farms').select('name, address, phone').limit(1).maybeSingle()
    if (!farmRes.error && farmRes.data) farm = farmRes.data
  }

  return {
    ...(batch as any),
    species: speciesName,
    weight_kg: Number((harvest as any).total_weight ?? 0),
    harvest_date: String((harvest as any).harvest_date ?? ''),
    customer_name: (batch as any).customer_name ?? null,
    delivery_date: (batch as any).delivery_date ?? null,
    farms: farm,
    ponds: pond ? { code: pond.code ?? null, name: pond.name ?? null } : null,
  } as PublicBatchTrace
}

