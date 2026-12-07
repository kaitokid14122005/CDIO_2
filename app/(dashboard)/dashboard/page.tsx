'use client'

// ============================================
// VIEW: Dashboard Page (Thin Shell)
// Chỉ dùng hook và render components
// ============================================

import { useDashboard } from '@/hooks/use-dashboard'
import { KPICards } from '@/components/dashboard/kpi-cards'
import { ProductionChart } from '@/components/dashboard/production-chart'
import { FeedCostChart } from '@/components/dashboard/feed-cost-chart'
import { AlertsList } from '@/components/dashboard/alerts-list'
import { RecentHarvests } from '@/components/dashboard/recent-harvests'
import { SmartOperationsHub } from '@/components/dashboard/smart-operations-hub'
import { Skeleton } from '@/components/ui/skeleton'

export default function DashboardPage() {
  const { loading, kpiData, productionData, feedCostData, alerts, harvests } =
    useDashboard()

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-[380px]" />
          <Skeleton className="h-[380px]" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Tổng quan tình trạng trại nuôi thủy sản
        </p>
      </div>

      {kpiData && <KPICards data={kpiData} />}

      <SmartOperationsHub />

      <div className="grid gap-6 lg:grid-cols-2">
        <ProductionChart data={productionData} />
        <FeedCostChart data={feedCostData} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AlertsList alerts={alerts} />
        <RecentHarvests harvests={harvests} />
      </div>
    </div>
  )
}
