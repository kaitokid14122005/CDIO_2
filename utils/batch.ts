export const generateBatchCode = () => {
  const date = new Date()
  const ym = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `TS-${ym}-${rand}`
}

export const getBatchTraceUrl = (batchCode: string) => {
  let baseUrl = process.env.NEXT_PUBLIC_APP_URL || ''

  if (typeof window !== 'undefined') {
    const { origin, hostname } = window.location
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1'

    // If app is already accessed via LAN/domain, trust current origin.
    // Use NEXT_PUBLIC_APP_URL only when developing on localhost.
    baseUrl = isLocalhost ? (baseUrl || origin) : origin
  }

  return `${baseUrl}/trace/${batchCode}`
}
