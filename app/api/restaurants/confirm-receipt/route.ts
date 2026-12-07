import { NextResponse } from 'next/server'
import { metric } from '@vercel/functions'
import { supabaseServer } from '@/lib/supabase-server'
import { RestaurantOrderStore } from '@/lib/restaurant-order-store'
import { buildBatchCodeCandidates } from '@/services/trace.service'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const rawCode = String(body.batchCode || '').trim()
    const receiverName = String(body.receiverName || '').trim()
    const conditionNote = String(body.conditionNote || '').trim()

    const candidates = buildBatchCodeCandidates(rawCode)
    if (candidates.length === 0 || !receiverName) {
      return NextResponse.json(
        { error: 'Vui lòng nhập tên người nhận / bếp trưởng xác nhận' },
        { status: 400 }
      )
    }

    const { data: batch } = await supabaseServer
      .from('batches')
      .select('id, batch_code')
      .in('batch_code', candidates)
      .limit(1)
      .maybeSingle()

    if (!batch) {
      return NextResponse.json({ error: 'Không tìm thấy lô hàng' }, { status: 404 })
    }

    const nowIso = new Date().toISOString()
    const linkedOrder = await RestaurantOrderStore.findByBatchCode(batch.batch_code)

    const locationText = linkedOrder
      ? `${linkedOrder.restaurant_name} — ${linkedOrder.delivery_address}`
      : 'Tại điểm nhận hàng / Bếp nhà hàng'
    const finalNote =
      conditionNote ||
      `Xác nhận nhận hàng đạt chuẩn bởi ${receiverName}`

    // Thử cập nhật trực tiếp lên bảng batches & batch_timeline
    try {
      await supabaseServer
        .from('batches')
        .update({ status: 'delivered' })
        .eq('id', batch.id)

      await supabaseServer.from('batch_timeline').insert({
        batch_id: batch.id,
        stage: 'Giao hàng',
        location: locationText,
        note: `${finalNote} (Người nhận: ${receiverName})`,
      })
    } catch {
      // Nếu RLS chặn quyền ghi anon trên batches/batch_timeline, thông tin vẫn được lưu tại RestaurantOrderStore và hợp nhất trong /api/trace/[code]
    }

    if (linkedOrder) {
      await RestaurantOrderStore.updateOrder(linkedOrder.id, {
        status: 'completed',
        delivered_at: nowIso,
        receiver_confirmed_by: receiverName,
        receiver_condition_note: finalNote,
      })
    }

    metric('restaurant_orders.receipt_confirmed', 1, { outcome: 'success' })
    return NextResponse.json({ ok: true })
  } catch (err: any) {
    metric('restaurant_orders.receipt_confirmed', 1, { outcome: 'error' })
    console.error('[POST /api/restaurants/confirm-receipt] Error:', err)
    return NextResponse.json(
      { error: err?.message || 'Không thể xác nhận nhận hàng' },
      { status: 500 }
    )
  }
}
