'use client'

// ============================================
// ViewModel: useTraceability Hook
// Quản lý state và logic cho Traceability page
// ============================================

import { useState } from 'react'
import { fetchPublicBatchTrace, type PublicBatchTrace } from '@/services/trace.service'

export function useTraceability() {
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [traceData, setTraceData] = useState<PublicBatchTrace | null>(null)
  const [notFound, setNotFound] = useState(false)

  const handleSearch = async (query?: unknown) => {
    const rawQuery = typeof query === 'string' ? query : searchQuery
    const normalizedQuery = rawQuery.trim()
    if (!normalizedQuery) return

    if (query !== undefined) {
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
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch()
  }

  return {
    searchQuery,
    setSearchQuery,
    loading,
    traceData,
    notFound,
    handleSearch,
    handleKeyDown,
  }
}
