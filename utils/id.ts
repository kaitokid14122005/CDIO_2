const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function shortenId(value: string, opts?: { head?: number; tail?: number }) {
  const raw = value?.trim?.() ?? ''
  if (!raw) return ''

  const head = opts?.head ?? 8
  const tail = opts?.tail ?? 4
  if (raw.length <= head + tail + 1) return raw

  // Prefer shortening UUID-looking values; otherwise still shorten if very long.
  const shouldShorten = UUID_RE.test(raw) || raw.length >= 24
  if (!shouldShorten) return raw

  return `${raw.slice(0, head)}…${raw.slice(-tail)}`
}

