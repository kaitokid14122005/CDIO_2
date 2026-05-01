import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

/**
 * POST /api/alerts/cleanup
 * Xóa cảnh báo trùng lặp trong bảng alerts:
 * Với mỗi cặp (pond_id, type), chỉ giữ lại bản ghi mới nhất.
 */
export async function POST(request: Request) {
  const apiKey = request.headers.get('x-api-key')
  const expectedApiKey = process.env.IOT_INGEST_API_KEY

  if (expectedApiKey && apiKey !== expectedApiKey) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Lấy tất cả cảnh báo, sắp xếp theo pond_id, type, và thời gian tạo (mới nhất trước)
    const { data: allAlerts, error: fetchError } = await supabaseServer
      .from('alerts')
      .select('id, pond_id, type, created_at')
      .order('created_at', { ascending: false })

    if (fetchError) throw fetchError
    if (!allAlerts || allAlerts.length === 0) {
      return NextResponse.json({ ok: true, deleted: 0, message: 'Không có cảnh báo nào' })
    }

    // Tìm các ID trùng lặp cần xóa (giữ lại ID đầu tiên của mỗi cặp pond_id+type)
    const seen = new Map<string, string>() // key → id (cần giữ lại)
    const toDelete: string[] = []

    for (const alert of allAlerts) {
      const key = `${alert.pond_id}::${alert.type}`
      if (seen.has(key)) {
        // Bản ghi này là trùng lặp → xóa
        toDelete.push(alert.id)
      } else {
        // Bản ghi mới nhất của cặp này → giữ lại
        seen.set(key, alert.id)
      }
    }

    if (toDelete.length === 0) {
      return NextResponse.json({ ok: true, deleted: 0, message: 'Không có cảnh báo trùng lặp' })
    }

    const { error: deleteError } = await supabaseServer
      .from('alerts')
      .delete()
      .in('id', toDelete)

    if (deleteError) throw deleteError

    return NextResponse.json({
      ok: true,
      deleted: toDelete.length,
      message: `Đã xóa ${toDelete.length} cảnh báo trùng lặp`,
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Cleanup failed', details: err?.message },
      { status: 500 }
    )
  }
}
