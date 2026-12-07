import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { metric } from '@vercel/functions'
import {
  RestaurantOrderStore,
  type TransportMode,
} from '@/lib/restaurant-order-store'
import { generateBatchCode } from '@/utils/batch'

function createUserSupabase(request: Request) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader) return null
  const token = authHeader.replace('Bearer ', '').trim()
  if (!token) return null

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    }
  )
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D+/g, '')
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const lookup = (searchParams.get('lookup') || '').trim()

    // 1. Tra cứu công khai dành cho Nhà hàng theo Mã đơn (RO-...) hoặc SĐT liên hệ
    if (lookup) {
      const { orders } = await RestaurantOrderStore.listOrders()
      const upperLookup = lookup.toUpperCase()
      const phoneDigits = normalizePhone(lookup)

      const matched = orders.filter((o) => {
        if (o.order_code.toUpperCase() === upperLookup) return true
        if (o.batch_code && o.batch_code.toUpperCase() === upperLookup) return true
        if (phoneDigits.length >= 8 && normalizePhone(o.contact_phone).includes(phoneDigits)) {
          return true
        }
        return false
      })

      return NextResponse.json({ orders: matched })
    }

    // 2. Truy vấn đầy đủ dành cho Chủ trại trong Dashboard
    const userSb = createUserSupabase(request)
    if (!userSb) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const {
      data: { user },
    } = await userSb.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { orders } = await RestaurantOrderStore.listOrders(userSb)
    const visibleOrders = orders.filter(
      (o) => !o.farm_user_id || o.farm_user_id === user.id
    )

    return NextResponse.json({
      orders: visibleOrders,
    })
  } catch (err: any) {
    console.error('[GET /api/restaurants/orders] Error:', err)
    return NextResponse.json(
      { error: err?.message || 'Không thể tải danh sách đơn nhà hàng' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  const startedAt = performance.now()
  try {
    const body = await request.json()
    const restaurantName = String(body.restaurantName || '').trim()
    const contactName = String(body.contactName || '').trim()
    const contactPhone = String(body.contactPhone || '').trim()
    const deliveryAddress = String(body.deliveryAddress || '').trim()
    const speciesName = String(body.speciesName || '').trim()
    const weightKg = Number(body.requestedWeightKg)
    const targetSize = body.targetSize ? Number(body.targetSize) : null
    const transportMode: TransportMode =
      body.transportMode === 'ice_chilled' ? 'ice_chilled' : 'oxygen_tank'

    if (
      !restaurantName ||
      !contactName ||
      !contactPhone ||
      !deliveryAddress ||
      !speciesName ||
      !Number.isFinite(weightKg) ||
      weightKg <= 0
    ) {
      metric('restaurant_orders.created', 1, { outcome: 'invalid' })
      return NextResponse.json(
        { error: 'Vui lòng điền đầy đủ thông tin nhà hàng, địa chỉ, loài và khối lượng cần đặt' },
        { status: 400 }
      )
    }

    const neededAtDate = body.neededAt ? new Date(body.neededAt) : new Date()
    const neededAtIso = Number.isNaN(neededAtDate.getTime())
      ? new Date().toISOString()
      : neededAtDate.toISOString()

    const created = await RestaurantOrderStore.createOrder({
      farm_user_id: body.farmUserId || null,
      pond_id: body.pondId || null,
      pond_label: body.pondLabel || null,
      species_name: speciesName,
      restaurant_name: restaurantName,
      contact_name: contactName,
      contact_phone: contactPhone,
      delivery_address: deliveryAddress,
      requested_weight_kg: weightKg,
      target_size: targetSize && targetSize > 0 ? targetSize : null,
      transport_mode: transportMode,
      needed_at: neededAtIso,
      time_slot: body.timeSlot || 'morning_early',
      notes: body.notes?.trim() || null,
    })

    metric('restaurant_orders.created', 1, {
      outcome: 'success',
      transport_mode: transportMode,
    })
    return NextResponse.json({ data: created }, { status: 201 })
  } catch (err: any) {
    metric('restaurant_orders.created', 1, { outcome: 'error' })
    console.error('[POST /api/restaurants/orders] Error:', err)
    return NextResponse.json(
      { error: err?.message || 'Không thể gửi yêu cầu đặt hàng' },
      { status: 500 }
    )
  } finally {
    metric('restaurant_orders.duration_ms', performance.now() - startedAt)
  }
}

export async function PATCH(request: Request) {
  try {
    const userSb = createUserSupabase(request)
    if (!userSb) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const {
      data: { user },
    } = await userSb.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { orderId, action } = body as { orderId: string; action: string }
    if (!orderId || !action) {
      return NextResponse.json({ error: 'Missing orderId or action' }, { status: 400 })
    }

    const { orders } = await RestaurantOrderStore.listOrders(userSb)
    const order = orders.find((o) => o.id === orderId)
    if (!order) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 })
    }

    if (action === 'confirm') {
      const updated = await RestaurantOrderStore.updateOrder(
        orderId,
        { status: 'confirmed', farm_user_id: user.id },
        userSb
      )
      return NextResponse.json({ data: updated })
    }

    if (action === 'cancel') {
      const updated = await RestaurantOrderStore.updateOrder(
        orderId,
        { status: 'cancelled', farm_user_id: user.id },
        userSb
      )
      return NextResponse.json({ data: updated })
    }

    // Kéo lưới xuất ao -> tự động tạo Harvest + Batch QR + Hành trình vận chuyển lên Nhà hàng
    if (action === 'dispatch') {
      const pondId = String(body.pondId || order.pond_id || '').trim()
      const actualWeight = Number(body.actualWeightKg || order.requested_weight_kg)
      const actualSize = Number(body.actualSize || order.target_size || 25)
      const unitPrice = Number(body.unitPrice || 140000)
      const vehiclePlate = String(body.vehiclePlate || '').trim()
      const driverName = String(body.driverName || '').trim()
      const driverPhone = String(body.driverPhone || '').trim()
      const dispatchNote = String(body.dispatchNote || '').trim()
      const originUrl = new URL(request.url).origin

      if (!pondId) {
        return NextResponse.json(
          { error: 'Vui lòng chọn ao nuôi xuất hàng' },
          { status: 400 }
        )
      }

      const nowIso = new Date().toISOString()

      // 1. Tạo bản ghi Thu hoạch (harvests)
      const { data: harvestRow, error: harvestErr } = await userSb
        .from('harvests')
        .insert({
          user_id: user.id,
          pond_id: pondId,
          harvest_date: nowIso,
          total_weight: actualWeight,
          average_size: actualSize,
          survival_rate: 90,
          fcr: 1.2,
          quality_notes:
            order.transport_mode === 'oxygen_tank'
              ? `Xuất cá/tôm bơi sống theo đơn ${order.restaurant_name}`
              : `Xuất ướp đá tiêu chuẩn 0–4°C theo đơn ${order.restaurant_name}`,
        })
        .select('*')
        .single()

      if (harvestErr || !harvestRow) {
        throw harvestErr || new Error('Không thể tạo bản ghi thu hoạch')
      }

      // 2. Tạo Lô hàng truy xuất QR (batches)
      const batchCode = generateBatchCode()
      const qrUrl = `${originUrl}/trace/${batchCode}`
      const { data: batchRow, error: batchErr } = await userSb
        .from('batches')
        .insert({
          user_id: user.id,
          harvest_id: harvestRow.id,
          batch_code: batchCode,
          status: 'shipped',
          customer_name: order.restaurant_name,
          delivery_date: order.needed_at || nowIso,
          qr_url: qrUrl,
          unit_price: unitPrice,
        })
        .select('*')
        .single()

      if (batchErr || !batchRow) {
        throw batchErr || new Error('Không thể tạo lô hàng truy xuất')
      }

      // 3. Ghi nhận liền 2 mốc Hành trình: Thu hoạch theo đơn & Xuất xe vận chuyển lên Nhà hàng
      const transportLabel =
        order.transport_mode === 'oxygen_tank'
          ? 'Xe bồn sục oxy (giao sống)'
          : 'Thùng bảo ôn ướp đá vảy 0–4°C'
      const vehicleSummary = [
        vehiclePlate ? `Biển số ${vehiclePlate}` : null,
        driverName ? `Tài xế ${driverName}` : null,
        driverPhone ? `(${driverPhone})` : null,
      ]
        .filter(Boolean)
        .join(' · ')

      try {
        await userSb.from('batch_timeline').insert([
          {
            batch_id: batchRow.id,
            stage: 'Thu hoạch',
            location: 'Tại bờ ao trang trại',
            note: `Kéo lưới xuất đơn ${order.order_code} cho ${order.restaurant_name} · ${actualWeight} kg (Size ${actualSize} con/kg)`,
          },
          {
            batch_id: batchRow.id,
            stage: 'Vận chuyển',
            location: `${transportLabel}${vehicleSummary ? ` — ${vehicleSummary}` : ''}`,
            note:
              dispatchNote ||
              `Đang vận chuyển trực tiếp từ trại lên ${order.restaurant_name} (${order.delivery_address})`,
          },
        ])
      } catch (tlErr) {
        console.warn('[PATCH /api/restaurants/orders] Timeline insert warning:', tlErr)
      }

      // 4. Cập nhật trạng thái đơn Nhà hàng -> delivering
      const updated = await RestaurantOrderStore.updateOrder(
        orderId,
        {
          farm_user_id: user.id,
          pond_id: pondId,
          status: 'delivering',
          batch_id: batchRow.id,
          batch_code: batchCode,
          driver_name: driverName || null,
          driver_phone: driverPhone || null,
          vehicle_plate: vehiclePlate || null,
          dispatch_note: dispatchNote || null,
          dispatched_at: nowIso,
        },
        userSb
      )

      metric('restaurant_orders.dispatched', 1, {
        transport_mode: order.transport_mode,
      })

      return NextResponse.json({
        data: updated,
        batchCode,
        qrUrl,
      })
    }

    // Chốt đã giao hàng thành công tới bếp/bể nhà hàng
    if (action === 'complete') {
      const nowIso = new Date().toISOString()
      if (order.batch_id) {
        await userSb
          .from('batches')
          .update({ status: 'delivered' })
          .eq('id', order.batch_id)

        await userSb.from('batch_timeline').insert({
          batch_id: order.batch_id,
          stage: 'Giao hàng',
          location: `${order.restaurant_name} — ${order.delivery_address}`,
          note:
            body.conditionNote ||
            `Đã bàn giao đủ lô hàng tại bếp/bể chứa ${order.restaurant_name}`,
        })
      }

      const updated = await RestaurantOrderStore.updateOrder(
        orderId,
        {
          status: 'completed',
          delivered_at: nowIso,
          receiver_confirmed_by: body.receiverName || order.contact_name,
          receiver_condition_note: body.conditionNote || 'Hàng tươi khỏe đạt chuẩn nhà hàng',
        },
        userSb
      )
      return NextResponse.json({ data: updated })
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
  } catch (err: any) {
    console.error('[PATCH /api/restaurants/orders] Error:', err)
    return NextResponse.json(
      { error: err?.message || 'Không thể xử lý thao tác đơn hàng' },
      { status: 500 }
    )
  }
}
