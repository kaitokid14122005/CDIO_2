import { shortenId } from '@/utils/id'

type PondLite = {
  id?: string
  code?: string | null
  name?: string | null
}

function extractNumericCode(code?: string | null) {
  const raw = (code ?? '').trim()
  if (!raw) return null
  const digits = raw.replace(/\D+/g, '')
  return digits ? digits : null
}

function ensureAoPrefix(value: string) {
  const v = value.trim()
  if (!v) return v
  return /^ao\b/i.test(v) ? v : `Ao ${v}`
}

function normalizePondCode(code?: string | null) {
  const raw = (code ?? '').trim().toUpperCase()
  if (!raw) return null

  // Normalize variants like "ao a2", "A2", "02" -> "A02"
  const noAoPrefix = raw.replace(/^AO\s*/i, '')
  const onlyDigits = noAoPrefix.match(/^\d+$/)?.[0]
  if (onlyDigits) return `A${onlyDigits.padStart(2, '0')}`

  const alphaNum = noAoPrefix.match(/^([A-Z]+)\s*0*(\d+)$/)
  if (alphaNum) {
    const [, alpha, numeric] = alphaNum
    return `${alpha}${numeric.padStart(2, '0')}`
  }

  return noAoPrefix
}

export function formatPondLabel(input: { pond?: PondLite | null; pondId?: string | null }) {
  const name = input.pond?.name?.trim() ?? ''
  const normalizedCode = normalizePondCode(input.pond?.code)
  const numeric = extractNumericCode(normalizedCode)

  // Prefer stable pond code from master pond list to keep labels
  // consistent across Dashboard and IoT screens.
  if (normalizedCode) {
    return `Ao ${normalizedCode}`
  }

  if (name && numeric) {
    return `${ensureAoPrefix(name)} · ${numeric}`
  }

  if (name) return ensureAoPrefix(name)

  // Fallback: show shortened UUID
  const pid = input.pondId?.trim() ?? input.pond?.id?.trim?.() ?? ''
  return pid ? `Ao ${shortenId(pid)}` : 'Ao -'
}

