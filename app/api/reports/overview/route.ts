import { NextResponse } from 'next/server'
import { ApiService, type QuarterSelection } from '@/services/api'

const ALLOWED_QUARTERS: QuarterSelection[] = ['q1', 'q2', 'q3', 'q4', 'all']

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const year = Number(searchParams.get('year') || new Date().getFullYear())
    const quarterRaw = (searchParams.get('quarter') || 'q1').toLowerCase()
    const quarter: QuarterSelection = ALLOWED_QUARTERS.includes(quarterRaw as QuarterSelection)
      ? (quarterRaw as QuarterSelection)
      : 'q1'

    if (!Number.isFinite(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: 'Invalid year' }, { status: 400 })
    }

    const data = await ApiService.getReportOverview(year, quarter)
    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Failed to fetch report overview', details: err?.message || 'Unknown error' },
      { status: 500 }
    )
  }
}
