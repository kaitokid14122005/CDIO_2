'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { ArrowLeft, BarChart3, DollarSign, Package, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// We will create these components next
import { ProductionReportTab } from './_tabs/production'
import { RevenueReportTab } from './_tabs/revenue'
import { CostReportTab } from './_tabs/cost'
import { InventoryReportTab } from './_tabs/inventory'
import { ApiService } from '@/services/api'

const currentYear = new Date().getFullYear()
const availableYears = Array.from({ length: currentYear - 2023 + 2 }, (_, i) => (currentYear + 1 - i).toString())

function ReportDetailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get('tab') || 'production'
  const yearParam = searchParams.get('year') || currentYear.toString()

  const [activeTab, setActiveTab] = useState(tabParam)
  const [year, setYear] = useState(yearParam)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setActiveTab(tabParam)
  }, [tabParam])

  useEffect(() => {
    async function fetchDetailedData() {
      try {
        setLoading(true)
        // Call ApiService directly on the client to ensure user session is available
        const detailedData = await ApiService.getDetailedReportData()
        setData(detailedData)
      } catch (err: any) {
        setError(err.message || 'Lỗi tải dữ liệu chi tiết')
      } finally {
        setLoading(false)
      }
    }
    fetchDetailedData()
  }, [])

  const handleTabChange = (value: string) => {
    setActiveTab(value)
    router.replace(`/reports/detail?tab=${value}&year=${year}`)
  }

  const handleYearChange = (value: string) => {
    setYear(value)
    router.replace(`/reports/detail?tab=${activeTab}&year=${value}`)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/reports')} aria-label="Quay lại">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Chi tiết Báo cáo</h1>
            <p className="text-muted-foreground">Phân tích chuyên sâu dữ liệu hệ thống</p>
          </div>
        </div>
        <Select value={year} onValueChange={handleYearChange}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Năm" />
          </SelectTrigger>
          <SelectContent>
            {availableYears.map((y) => (
              <SelectItem key={y} value={y}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-4 lg:w-[580px]">
          <TabsTrigger
            value="production"
            className="flex items-center gap-2"
            tabIndex={0}
            aria-expanded={activeTab === 'production'}
          >
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Sản lượng</span>
          </TabsTrigger>
          <TabsTrigger
            value="revenue"
            className="flex items-center gap-2"
            tabIndex={0}
            aria-expanded={activeTab === 'revenue'}
          >
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Doanh thu</span>
          </TabsTrigger>
          <TabsTrigger
            value="cost"
            className="flex items-center gap-2"
            tabIndex={0}
            aria-expanded={activeTab === 'cost'}
          >
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Chi phí</span>
          </TabsTrigger>
          <TabsTrigger
            value="inventory"
            className="flex items-center gap-2"
            tabIndex={0}
            aria-expanded={activeTab === 'inventory'}
          >
            <Package className="h-4 w-4" />
            <span className="hidden sm:inline">Tồn kho</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-96 w-full" />
            </div>
          ) : error ? (
            <div className="rounded-lg bg-destructive/15 p-4 text-destructive">
              {error}
            </div>
          ) : (
            <>
              <TabsContent value="production">
                <ProductionReportTab data={data} year={Number(year)} />
              </TabsContent>
              <TabsContent value="revenue">
                <RevenueReportTab data={data} year={Number(year)} />
              </TabsContent>
              <TabsContent value="cost">
                <CostReportTab data={data} year={Number(year)} />
              </TabsContent>
              <TabsContent value="inventory">
                <InventoryReportTab data={data} />
              </TabsContent>
            </>
          )}
        </div>
      </Tabs>
    </div>
  )
}

export default function DetailedReportPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ReportDetailContent />
    </Suspense>
  )
}
