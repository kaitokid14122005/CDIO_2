/* eslint-disable no-console */
import fs from 'node:fs'
import path from 'node:path'

function loadEnvFromLocalFile() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    if (!line || line.startsWith('#')) continue
    const idx = line.indexOf('=')
    if (idx <= 0) continue
    const key = line.slice(0, idx).trim()
    const value = line.slice(idx + 1).trim()
    if (process.env[key] === undefined) process.env[key] = value
  }
}

function rnd(min, max) {
  return min + Math.random() * (max - min)
}

function makePayload() {
  return {
    deviceId: process.env.IOT_DEVICE_ID || 'SIM-ESP32-AO01',
    // Use pond code to stay synchronized with standardized ponds A01..A04.
    pondId: process.env.IOT_POND_ID || 'A01',
    measuredAt: new Date().toISOString(),
    ph: Number(rnd(7.1, 8.5).toFixed(2)),
    dissolvedOxygen: Number(rnd(4.5, 8.2).toFixed(2)),
    temperature: Number(rnd(26.0, 31.5).toFixed(2)),
    salinity: Number(rnd(8.0, 16.0).toFixed(2)),
    battery: Number(rnd(72, 100).toFixed(1)),
    signalRssi: Math.round(rnd(-80, -54)),
    qualityFlag: Math.random() < 0.9 ? 'good' : 'suspect',
  }
}

async function postOnce(baseUrl, apiKey) {
  const payload = makePayload()
  const response = await fetch(`${baseUrl}/api/iot/ingest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify(payload),
  })

  const text = await response.text()
  console.log(
    `[${new Date().toLocaleTimeString('vi-VN')}] status=${response.status} payload=${payload.deviceId}/${payload.pondId} body=${text}`
  )
}

async function main() {
  loadEnvFromLocalFile()

  const baseUrl =
    process.env.IOT_BASE_URL ||
    'http://localhost:3000' ||
    process.env.NEXT_PUBLIC_APP_URL
  const apiKey = process.env.IOT_INGEST_API_KEY || ''
  const intervalSec = Number(process.env.IOT_SIM_INTERVAL_SEC || '10')
  const total = Number(process.env.IOT_SIM_TOTAL || '0') // 0 = infinity
  const pondIdEnv = process.env.IOT_POND_ID || 'ALL'

  console.log(`Simulator started -> ${baseUrl}/api/iot/ingest`)
  console.log(
    `interval=${intervalSec}s total=${total === 0 ? 'infinite' : total}`
  )

  let count = 0
  
  // Helper to get active ponds if IOT_POND_ID is 'ALL'
  async function getPonds() {
    if (pondIdEnv !== 'ALL') return [{ id: pondIdEnv, code: pondIdEnv }]
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      if (!supabaseUrl || !serviceKey) return [{ id: 'A01', code: 'A01' }]
      
      const res = await fetch(`${supabaseUrl}/rest/v1/ponds?select=id,code&status=eq.active`, {
        headers: { 'apikey': serviceKey, 'Authorization': `Bearer ${serviceKey}`, 'Prefer': 'return=representation' }
      })
      const data = await res.json()
      return data
    } catch (e) {
      return [{ id: 'A01', code: 'A01' }]
    }
  }

  while (true) {
    const pondsToSimulate = await getPonds()
    
    for (const pond of pondsToSimulate) {
      count += 1
      try {
        const payload = makePayload()
        payload.pondId = pond.id
        payload.deviceId = `SIM-${pond.code}`
        
        // Optional: Trigger bad data for testing alerts
        if (process.env.IOT_BAD_DATA === 'true' && Math.random() < 0.3) {
          payload.ph = 6.2
          payload.dissolvedOxygen = 2.5
        }

        const response = await fetch(`${baseUrl}/api/iot/ingest`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
          },
          body: JSON.stringify(payload),
        })

        const text = await response.text()
        console.log(
          `[${new Date().toLocaleTimeString('vi-VN')}] pond=${pond.code} status=${response.status} body=${text}`
        )
      } catch (err) {
        console.error(
          `[${new Date().toLocaleTimeString('vi-VN')}] request failed for ${pond.code}:`,
          err?.message || err
        )
      }
      
      if (total > 0 && count >= total) break
    }

    if (total > 0 && count >= total) break
    await new Promise((resolve) => setTimeout(resolve, intervalSec * 1000))
  }
}

main()
