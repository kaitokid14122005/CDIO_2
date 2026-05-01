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

export function formatPondLabel(input: { pond?: PondLite | null; pondId?: string | null }) {
  const name = input.pond?.name?.trim() ?? ''
  const numeric = extractNumericCode(input.pond?.code)

  if (name && numeric) {
    return `${ensureAoPrefix(name)} · ${numeric}`
  }

  if (name) return ensureAoPrefix(name)

  // Fallback: show shortened UUID
  const pid = input.pondId?.trim() ?? input.pond?.id?.trim?.() ?? ''
  return pid ? `Ao ${shortenId(pid)}` : 'Ao -'
}

