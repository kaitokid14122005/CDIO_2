'use client'

import Link from 'next/link'
import { Waves, TrendingUp, AlertTriangle, Package } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { KPISummary } from '@/models/types'

interface KPICardsProps {
  data: KPISummary
}

export function KPICards({ data }: KPICardsProps) {
  const cards = [
    {
      title: 'Tổng ao đang nuôi',
      value: data.totalActivePonds,
      icon: Waves,
      description: 'Ao hoạt động',
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      href: '/ponds',
    },
    {
      title: 'Sản lượng tháng này',
      value: `${data.monthlyProduction.toLocaleString()} kg`,
      icon: TrendingUp,
      description: data.productionChangePct != null
        ? `${data.productionChangePct >= 0 ? 'Tăng' : 'Giảm'} ${Math.abs(data.productionChangePct).toFixed(1)}% so với tháng trước`
        : 'Chưa có dữ liệu tháng trước',
      color: data.productionChangePct != null && data.productionChangePct < 0 ? 'text-destructive' : 'text-success',
      bgColor: data.productionChangePct != null && data.productionChangePct < 0 ? 'bg-destructive/10' : 'bg-success/10',
      href: '/harvest',
    },
    {
      title: 'Ao cần chú ý',
      value: data.warningPonds,
      icon: AlertTriangle,
      description: 'Vượt ngưỡng cảnh báo',
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      href: '/iot',
    },
    {
      title: 'Lô hàng chưa truy xuất',
      value: data.untracedBatches,
      icon: Package,
      description: 'Thiếu dữ liệu hành trình',
      color: 'text-muted-foreground',
      bgColor: 'bg-muted',
      href: '/traceability',
    },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Link key={card.title} href={card.href} className="block group">
          <Card className="transition-all group-hover:border-primary/40 group-hover:shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium group-hover:text-primary transition-colors">{card.title}</CardTitle>
              <div className={`rounded-lg p-2 ${card.bgColor}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.description}</p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  )
}
