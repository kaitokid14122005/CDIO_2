'use client'

import { FileDown, BarChart3, TrendingUp, DollarSign, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Báo cáo</h1>
          <p className="text-muted-foreground">Xem và xuất các báo cáo thống kê</p>
        </div>
        <div className="flex gap-2">
          <Select defaultValue="2025">
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Năm" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2023">2023</SelectItem>
            </SelectContent>
          </Select>
          <Select defaultValue="q1">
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
                <Button variant="outline" size="sm" className="flex-1">
                  Xem báo cáo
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
          <CardTitle>Tổng quan Quý 1/2025</CardTitle>
          <CardDescription>Số liệu tổng hợp quý 1 năm 2025</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Tổng sản lượng</p>
              <p className="text-2xl font-bold">28,500 kg</p>
              <p className="text-xs text-success">+15% so với Q4/2024</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Doanh thu</p>
              <p className="text-2xl font-bold">2.85 tỷ</p>
              <p className="text-xs text-success">+12% so với Q4/2024</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Chi phí</p>
              <p className="text-2xl font-bold">1.52 tỷ</p>
              <p className="text-xs text-destructive">+8% so với Q4/2024</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Lợi nhuận</p>
              <p className="text-2xl font-bold">1.33 tỷ</p>
              <p className="text-xs text-success">+18% so với Q4/2024</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
