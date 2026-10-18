'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Waves, Calendar, Fish, Ruler, Loader2, Edit2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { WaterParamsChart } from '@/components/ponds/water-params-chart'
import { ApiService } from '@/services/api'
import type { Pond, WaterParameter, FeedingLog, PondStatus } from '@/models/types'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const statusConfig: Record<
  PondStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  active: { label: 'Đang nuôi', variant: 'default' },
  warning: { label: 'Cảnh báo', variant: 'secondary' },
  resting: { label: 'Nghỉ', variant: 'outline' },
  cleaning: { label: 'Vệ sinh', variant: 'outline' },
  error: { label: 'Lỗi', variant: 'destructive' },
}

export default function PondDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [pond, setPond] = useState<Pond | null>(null)
  const [waterParams, setWaterParams] = useState<WaterParameter[]>([])
  const [feedingLogs, setFeedingLogs] = useState<FeedingLog[]>([])
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const handleUpdateStatus = async (newStatus: PondStatus) => {
    if (!pond || newStatus === pond.status) return
    setUpdatingStatus(true)
    try {
      await ApiService.updatePondStatus(pond.id, newStatus)
      setPond({ ...pond, status: newStatus })
    } catch (error) {
      console.error('Failed to update status:', error)
      alert('Không thể cập nhật trạng thái')
    } finally {
      setUpdatingStatus(false)
    }
  }

  useEffect(() => {
    async function loadData() {
      try {
        const pondId = params.id as string
        const [pondData, waterData, feedingData] = await Promise.all([
          ApiService.getPondById(pondId),
          ApiService.getWaterParameters(pondId, 1000),
          ApiService.getFeedingLogs(pondId, 1000),
        ])

        if (pondData) {
          setPond(pondData)
          setWaterParams(waterData)
          setFeedingLogs(feedingData)
        }
      } catch (error) {
        console.error('Failed to load pond data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [params.id])

  const formatDate = (date?: Date) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('vi-VN')
  }

  const getSessionLabel = (session: string) => {
    const labels: Record<string, string> = {
      morning: 'Sáng',
      afternoon: 'Chiều',
      evening: 'Tối',
    }
    return labels[session] || session
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-32" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-1" />
          <Skeleton className="h-64 lg:col-span-2" />
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  if (!pond) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Không tìm thấy ao</p>
        <Button variant="link" onClick={() => router.push('/ponds')}>
          Quay lại danh sách ao
        </Button>
      </div>
    )
  }

  const status = statusConfig[pond.status] ?? {
    label: 'Không xác định',
    variant: 'outline' as const,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{pond.name}</h1>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 px-1 hover:bg-transparent" disabled={updatingStatus}>
                  <Badge
                    variant={status.variant}
                    className={
                      pond.status === 'warning'
                        ? 'bg-warning text-warning-foreground cursor-pointer'
                        : pond.status === 'active'
                          ? 'bg-success text-success-foreground cursor-pointer'
                          : 'cursor-pointer'
                    }
                  >
                    {updatingStatus && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                    {status.label}
                    <Edit2 className="ml-1 h-3 w-3 opacity-50" />
                  </Badge>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {Object.entries(statusConfig).map(([key, config]) => (
                  <DropdownMenuItem 
                    key={key} 
                    onClick={() => handleUpdateStatus(key as PondStatus)}
                    disabled={pond.status === key}
                  >
                    {config.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className="text-muted-foreground">Mã ao: {pond.code}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Thông tin cơ bản</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Fish className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Loại nuôi</p>
                <p className="font-medium">{pond.species?.name || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/10">
                <Ruler className="h-5 w-5 text-secondary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Diện tích</p>
                <p className="font-medium">{pond.area.toLocaleString()} m2</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                <Calendar className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Ngày thả giống</p>
                <p className="font-medium">{formatDate(pond.stockingDate)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                <Waves className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Số lượng thả</p>
                <p className="font-medium">
                  {pond.stockingQuantity?.toLocaleString() || '-'} con
                </p>
              </div>
            </div>
            {pond.stockingDate && (
              <div className="rounded-lg bg-primary/5 p-4 text-center space-y-1">
                <p className="text-3xl font-bold text-primary">
                  {pond.daysInCulture ?? '—'}
                </p>
                <p className="text-sm text-muted-foreground">Số ngày nuôi (từ ngày thả)</p>
                <p className="text-xs text-muted-foreground">
                  Bắt đầu nuôi cùng ngày thả giống: {formatDate(pond.stockingDate)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <WaterParamsChart
            data={waterParams}
            species={pond.species}
            pondName={pond.name}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nhật ký cho ăn gần đây</CardTitle>
        </CardHeader>
        <CardContent>
          {feedingLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Chưa có dữ liệu cho ăn
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Ca</TableHead>
                  <TableHead>Loại thức ăn</TableHead>
                  <TableHead className="text-right">Khối lượng</TableHead>
                  <TableHead>Ghi chú</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {feedingLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>{formatDate(log.loggedAt)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{getSessionLabel(log.session)}</Badge>
                    </TableCell>
                    <TableCell>{log.feedType}</TableCell>
                    <TableCell className="text-right">{log.amount} kg</TableCell>
                    <TableCell className="text-muted-foreground">
                      {log.notes || '-'}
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
