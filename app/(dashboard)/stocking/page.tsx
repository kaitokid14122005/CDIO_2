'use client'

import { useEffect, useState } from 'react'
import { Plus, FileDown, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/formatters'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { PondRepository } from '@/repositories/pond.repository'
import type { Pond } from '@/models/types'

const STATUS_LABEL: Record<string, string> = {
  active: 'Đang nuôi',
  warning: 'Cảnh báo',
  resting: 'Đang nghỉ',
  cleaning: 'Đang vệ sinh',
  error: 'Lỗi',
}

const STATUS_CLASS: Record<string, string> = {
  active: 'bg-green-100 text-green-800 hover:bg-green-100',
  warning: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
  resting: 'bg-slate-100 text-slate-700 hover:bg-slate-100',
  cleaning: 'bg-blue-100 text-blue-800 hover:bg-blue-100',
  error: 'bg-red-100 text-red-800 hover:bg-red-100',
}

export default function StockingPage() {
  const [ponds, setPonds] = useState<Pond[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadPonds() {
      try {
        // Lấy tất cả ao có trạng thái active hoặc warning (đang nuôi)
        const data = await PondRepository.findActive()
        setPonds(data)
      } catch (err) {
        console.error('Failed to load ponds:', err)
        setError('Không thể tải dữ liệu lô giống')
      } finally {
        setLoading(false)
      }
    }
    loadPonds()
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lô giống</h1>
          <p className="text-muted-foreground">
            Quản lý thông tin thả giống các ao nuôi
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <FileDown className="mr-2 h-4 w-4" />
            Xuất Excel
          </Button>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Tạo lô giống
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách lô giống đang nuôi</CardTitle>
          <CardDescription>
            {loading ? 'Đang tải...' : `${ponds.length} ao đang trong giai đoạn nuôi`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Đang tải dữ liệu...</span>
            </div>
          )}
          {error && (
            <p className="text-sm text-destructive text-center py-4">{error}</p>
          )}
          {!loading && !error && ponds.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Không có ao nào đang nuôi.
            </p>
          )}
          {!loading && !error && ponds.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ao</TableHead>
                  <TableHead>Loại giống</TableHead>
                  <TableHead className="text-right">Số lượng thả (con)</TableHead>
                  <TableHead>Ngày thả</TableHead>
                  <TableHead className="text-right">Diện tích (m²)</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ponds.map((pond) => (
                  <TableRow key={pond.id}>
                    <TableCell className="font-medium">
                      {pond.name || pond.code}
                    </TableCell>
                    <TableCell>
                      {pond.species?.name ?? <span className="text-muted-foreground italic">Chưa xác định</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      {pond.stockingQuantity
                        ? pond.stockingQuantity.toLocaleString('vi-VN')
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      {pond.stockingDate
                        ? formatDate(pond.stockingDate)
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      {pond.area ? pond.area.toLocaleString('vi-VN') : '—'}
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_CLASS[pond.status] ?? ''}>
                        {STATUS_LABEL[pond.status] ?? pond.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
