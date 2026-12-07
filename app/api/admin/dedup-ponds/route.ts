import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function createAuthenticatedClient(request: Request) {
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

export async function POST(request: Request) {
  try {
    const supabase = createAuthenticatedClient(request)
    if (!supabase) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Chỉ lấy và chuẩn hóa các ao thuộc sở hữu của user hiện tại
    const { data: allPonds, error: fetchError } = await supabase
      .from('ponds')
      .select('*')
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })

    if (fetchError) throw fetchError

    const seenCodes = new Set<string>()
    const duplicateIds: string[] = []
    const keptCodes: string[] = []

    for (const pond of allPonds ?? []) {
      const normalizedCode = String(pond.code || '').trim().toUpperCase()
      if (normalizedCode && !seenCodes.has(normalizedCode)) {
        seenCodes.add(normalizedCode)
        keptCodes.push(normalizedCode)
      } else {
        duplicateIds.push(pond.id)
      }
    }

    // Soft-delete chỉ các bản ghi trùng mã thay vì xóa cứng mất dữ liệu lịch sử
    if (duplicateIds.length > 0) {
      await supabase
        .from('ponds')
        .update({ deleted_at: new Date().toISOString() })
        .in('id', duplicateIds)
        .eq('user_id', user.id)
    }

    return NextResponse.json({
      success: true,
      kept: keptCodes,
      softDeletedDuplicates: duplicateIds.length,
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Failed to deduplicate ponds', details: err.message },
      { status: 500 }
    )
  }
}
