'use client'

// ============================================
// ViewModel: useTraceability Hook
// Quản lý state và nghiệp vụ cho trang Truy xuất nguồn gốc (Dashboard)
// ============================================

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ApiService } from '@/services/api'
import { fetchPublicBatchTrace, type PublicBatchTrace } from '@/services/trace.service'
import type { Batch } from '@/models/types'

const STAGE_TO_STATUS: Record<string, 'pending' | 'processing' | 'shipped' | 'delivered'> = {
  'Thu hoạch': 'pending',
  'Kiểm nghiệm': 'processing',
  'Đóng gói': 'processing',
  'Vận chuyển': 'shipped',
  'Giao hàng': 'delivered',
}

export function useTraceability() {
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [traceData, setTraceData] = useState<PublicBatchTrace | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [recentBatches, setRecentBatches] = useState<Batch[]>([])

  useEffect(() => {
    let active = true
    ApiService.getBatches()
      .then((list) => {
        if (active) setRecentBatches(list.slice(0, 8))
      })
      .catch(() => {
        // Ignore if unauthenticated or unavailable
      })
    return () => {
      active = false
    }
  }, [])

  const handleSearch = useCallback(
    async (query?: unknown) => {
      const rawQuery = typeof query === 'string' ? query : searchQuery
      const normalizedQuery = rawQuery.trim()
      if (!normalizedQuery) return

      if (typeof query === 'string') {
        setSearchQuery(normalizedQuery)
      }

      setLoading(true)
      setNotFound(false)
      try {
        const data = await fetchPublicBatchTrace(normalizedQuery)
        if (data) {
          setTraceData(data)
        } else {
          setNotFound(true)
          setTraceData(null)
        }
      } catch (err) {
        console.error('Failed to search:', err)
        setNotFound(true)
        setTraceData(null)
      } finally {
        setLoading(false)
      }
    },
    [searchQuery]
  )

  const refreshCurrentBatch = useCallback(async () => {
    if (!traceData?.batch_code) return
    const fresh = await fetchPublicBatchTrace(traceData.batch_code)
    if (fresh) setTraceData(fresh)
  }, [traceData?.batch_code])

  const handleUpdateStatus = async (
    status: 'pending' | 'processing' | 'shipped' | 'delivered'
  ) => {
    if (!traceData?.id) return
    setSubmitting(true)
    try {
      await ApiService.updateBatchStatus(traceData.id, status)
      await refreshCurrentBatch()
      toast.success('Đã cập nhật trạng thái lô hàng')
    } catch (err: any) {
      console.error('Failed to update status:', err)
      toast.error(err?.message || 'Không thể cập nhật trạng thái')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAddTimeline = async (input: {
    stage: string
    location?: string
    note?: string
  }): Promise<boolean> => {
    if (!traceData?.id || !input.stage.trim()) return false
    setSubmitting(true)
    try {
      await ApiService.addBatchTimelineItem({
        batchId: traceData.id,
        stage: input.stage,
        location: input.location,
        note: input.note,
        autoStatus: STAGE_TO_STATUS[input.stage],
      })
      await refreshCurrentBatch()
      toast.success(`Đã ghi nhận mốc "${input.stage}"`)
      return true
    } catch (err: any) {
      console.error('Failed to add timeline:', err)
      toast.error(err?.message || 'Không thể thêm mốc hành trình')
      return false
    } finally {
      setSubmitting(false)
    }
  }

  const handleAddCertificate = async (input: {
    certType: string
    issuedBy: string
    issuedDate?: string
    fileUrl?: string
  }): Promise<boolean> => {
    if (!traceData?.id || !input.certType.trim()) return false
    setSubmitting(true)
    try {
      await ApiService.addBatchCertificate({
        batchId: traceData.id,
        certType: input.certType,
        issuedBy: input.issuedBy,
        issuedDate: input.issuedDate,
        fileUrl: input.fileUrl,
      })
      await refreshCurrentBatch()
      toast.success('Đã đính kèm chứng nhận / phiếu kiểm nghiệm')
      return true
    } catch (err: any) {
      console.error('Failed to add certificate:', err)
      toast.error(err?.message || 'Không thể thêm chứng nhận')
      return false
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteCertificate = async (certId: string) => {
    if (!traceData?.id) return
    setSubmitting(true)
    try {
      await ApiService.deleteBatchCertificate(certId)
      await refreshCurrentBatch()
      toast.success('Đã gỡ chứng nhận khỏi lô hàng')
    } catch (err: any) {
      console.error('Failed to delete certificate:', err)
      toast.error(err?.message || 'Không thể xóa chứng nhận')
    } finally {
      setSubmitting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch()
  }

  return {
    searchQuery,
    setSearchQuery,
    loading,
    submitting,
    traceData,
    notFound,
    recentBatches,
    handleSearch,
    handleKeyDown,
    handleUpdateStatus,
    handleAddTimeline,
    handleAddCertificate,
    handleDeleteCertificate,
  }
}
