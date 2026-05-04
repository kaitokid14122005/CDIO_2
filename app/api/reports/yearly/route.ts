import { NextResponse } from 'next/server'
import { ApiService } from '@/services/api'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const yearRaw = searchParams.get('year')
    const year = yearRaw ? Number(yearRaw) : new Date().getFullYear()

    if (!Number.isFinite(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: 'Invalid year' }, { status: 400 })
    }

    const data = await ApiService.getYearlyReportSummary(year)
    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Failed to fetch yearly report summary', details: err?.message || 'Unknown error' },
      { status: 500 }
    )
  }
}
