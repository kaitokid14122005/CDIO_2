'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Pond, PondStatus } from '@/models/types'

interface PondCardProps {
  pond: Pond
}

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

export function PondCard({ pond }: PondCardProps) {
  const status = statusConfig[pond.status] ?? {
    label: 'Không xác định',
    variant: 'outline' as const,
  }

  const formatDate = (date?: Date) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('vi-VN')
  }

  return (
    <Link href={`/ponds/${pond.id}`}>
      <Card className="transition-all hover:shadow-md hover:border-primary/50 cursor-pointer">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{pond.name}</CardTitle>
            <Badge
              variant={status.variant}
              className={
                pond.status === 'warning'
                  ? 'bg-warning text-warning-foreground'
                  : pond.status === 'active'
                    ? 'bg-success text-success-foreground'
                    : ''
              }
            >
              {status.label}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Loại nuôi:</span>
              <span className="font-medium">{pond.species?.name || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Ngày thả giống:</span>
              <span className="font-medium">{formatDate(pond.stockingDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Số ngày nuôi:</span>
              <span className="font-medium">
                {pond.daysInCulture != null ? `${pond.daysInCulture} ngày` : '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Diện tích:</span>
              <span className="font-medium">{pond.area.toLocaleString()} m2</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
