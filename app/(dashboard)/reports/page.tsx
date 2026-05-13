'use client'

import Link from 'next/link'

import { FileDown, BarChart3, TrendingUp, DollarSign, Package } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ApiService, type QuarterSelection } from '@/services/api'
import type { ReportOverview } from '@/services/api'

const reportTypes = [
  {
    id: 'production',
    title: 'Báo cáo sản lượng',
    description: 'Thống kê sản lượng thu hoạch theo tháng/quý/năm',
    icon: BarChart3,
  },
  {
    id: 'revenue',
    title: 'Báo cáo doanh thu',
    description: 'Tổng hợp doanh thu và lợi nhuận theo kỳ',
    icon: TrendingUp,
  },
  {
    id: 'cost',
    title: 'Báo cáo chi phí',
    description: 'Chi tiết chi phí thức ăn, thuốc, nhân công',
    icon: DollarSign,
  },
  {
    id: 'inventory',
    title: 'Báo cáo tồn kho',
    description: 'Tình trạng thức ăn, thuốc còn lại',
    icon: Package,
  },
]

const currentYear = new Date().getFullYear()
const getCurrentQuarter = () => {
  const month = new Date().getMonth()
  return `q${Math.floor(month / 3) + 1}` as QuarterSelection
}

const availableYears = Array.from({ length: currentYear - 2023 + 2 }, (_, i) => (currentYear + 1 - i).toString())

export default function ReportsPage() {
  const [year, setYear] = useState(currentYear.toString())
  const [quarter, setQuarter] = useState<QuarterSelection>(getCurrentQuarter())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [overview, setOverview] = useState<ReportOverview | null>(null)
  const [yearlyData, setYearlyData] = useState<any[]>([])
  const [loadingYearly, setLoadingYearly] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        setError(null)
        
        // Call ApiService directly on the client to ensure user session is available
        const overviewData = await ApiService.getReportOverview(Number(year), quarter)
        setOverview(overviewData)

        setLoadingYearly(true)
        const yearlyData = await ApiService.getYearlyReportSummary(Number(year))
        setYearlyData(yearlyData)
        setLoadingYearly(false)
      } catch (err) {
        console.error('Failed to load report overview:', err)
        setError('Không thể tải số liệu báo cáo. Vui lòng kiểm tra lại kết nối.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [year, quarter])

  const periodLabel = useMemo(() => {
    if (quarter === 'all') return `Năm ${year}`
    const q = quarter.toUpperCase().replace('Q', 'Quý ')
    return `${q}/${year}`
  }, [quarter, year])

  const periodDescription = useMemo(() => {
    if (quarter === 'all') return `Số liệu tổng hợp năm ${year}`
    return `Số liệu tổng hợp ${quarter.toUpperCase().replace('Q', 'quý ')} năm ${year}`
  }, [quarter, year])

  const formatPercent = (value: number | null) => {
    if (value == null || !Number.isFinite(value)) return 'Không có kỳ so sánh'
    const sign = value >= 0 ? '+' : ''
    return `${sign}${value.toFixed(0)}% so với kỳ trước`
  }

  const formatCompactVnd = (value: number | null) => {
    if (value == null || !Number.isFinite(value)) return 'Chưa có dữ liệu'
    if (Math.abs(value) >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)} tỷ`
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} triệu`
    return `${Math.round(value).toLocaleString('vi-VN')} đ`
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Báo cáo</h1>
          <p className="text-muted-foreground">Xem và xuất các báo cáo thống kê</p>
        </div>
        <div className="flex gap-2">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Năm" />
            </SelectTrigger>
            <SelectContent>
              {availableYears.map((y) => (
                <SelectItem key={y} value={y}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={quarter} onValueChange={(value) => setQuarter(value as QuarterSelection)}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Quý" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="q1">Quý 1</SelectItem>
              <SelectItem value="q2">Quý 2</SelectItem>
              <SelectItem value="q3">Quý 3</SelectItem>
              <SelectItem value="q4">Quý 4</SelectItem>
              <SelectItem value="all">Cả năm</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reportTypes.map((report) => (
          <Card key={report.id} className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <report.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{report.title}</CardTitle>
                    <CardDescription>{report.description}</CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" asChild>
                  <Link href={report.id === 'inventory' ? '/inventory' : `/reports/detail?tab=${report.id}&year=${year}`}>
                    Xem chi tiết
                  </Link>
                </Button>
                <Button variant="outline" size="sm">
                  <FileDown className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tổng quan {periodLabel}</CardTitle>
          <CardDescription>{periodDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <p className="mb-4 text-sm text-destructive">{error}</p>
          )}
          <div className="grid gap-6 md:grid-cols-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Tổng sản lượng</p>
              <p className="text-2xl font-bold">
                {loading ? '...' : `${(overview?.productionKg ?? 0).toLocaleString('vi-VN')} kg`}
              </p>
              <p className="text-xs text-success">
                {loading ? 'Đang tải...' : formatPercent(overview?.productionChangePct ?? null)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Doanh thu</p>
              <p className="text-2xl font-bold">
                {loading ? '...' : formatCompactVnd(overview?.revenueVnd ?? null)}
              </p>
              <p className="text-xs text-muted-foreground">
                {loading ? 'Đang tải...' : formatPercent(overview?.revenueChangePct ?? null)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Chi phí</p>
              <p className="text-2xl font-bold">
                {loading ? '...' : formatCompactVnd(overview?.costVnd ?? 0)}
              </p>
              <p className="text-xs text-destructive">
                {loading ? 'Đang tải...' : formatPercent(overview?.costChangePct ?? null)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Lợi nhuận</p>
              <p className="text-2xl font-bold">
                {loading ? '...' : formatCompactVnd(overview?.profitVnd ?? null)}
              </p>
              <p className="text-xs text-muted-foreground">
                {loading ? 'Đang tải...' : formatPercent(overview?.profitChangePct ?? null)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Tồn kho</p>
              <p className="text-2xl font-bold">
                {loading ? '...' : `${overview?.inventoryStatus?.lowStockItems ?? 0} mục sắp hết`}
              </p>
              <p className="text-xs text-muted-foreground">
                {loading ? 'Đang tải...' : `Tổng số ${overview?.inventoryStatus?.totalItems ?? 0} mặt hàng`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Chi tiết dữ liệu các Quý năm {year}</CardTitle>
          <CardDescription>Bảng thống kê Sản lượng, Chi phí, Doanh thu và Lợi nhuận (chỉ tính các ao đã thu hoạch)</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingYearly ? (
            <p className="text-sm text-muted-foreground">Đang tải dữ liệu...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quý</TableHead>
                  <TableHead className="text-right">Sản lượng (kg)</TableHead>
                  <TableHead className="text-right">Doanh thu</TableHead>
                  <TableHead className="text-right">Chi phí</TableHead>
                  <TableHead className="text-right">Lợi nhuận</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {yearlyData.map((row) => (
                  <TableRow key={row.quarter}>
                    <TableCell className="font-medium">
                      {row.quarter.toUpperCase().replace('Q', 'Quý ')}
                    </TableCell>
                    <TableCell className="text-right">
                      {row.productionKg.toLocaleString('vi-VN')}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCompactVnd(row.revenueVnd)}
                    </TableCell>
                    <TableCell className="text-right text-destructive">
                      {formatCompactVnd(row.costVnd)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-bold ${
                        row.profitVnd >= 0 ? 'text-success' : 'text-destructive'
                      }`}
                    >
                      {formatCompactVnd(row.profitVnd)}
                    </TableCell>
                  </TableRow>
                ))}
                {yearlyData.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center">
                      Chưa có dữ liệu cho năm này
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
