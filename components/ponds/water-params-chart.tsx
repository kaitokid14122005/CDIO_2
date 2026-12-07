'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileDown } from 'lucide-react'
import type { WaterParameter, Species } from '@/models/types'
import { exportWaterParametersToExcel } from '@/services/export'

interface WaterParamsChartProps {
  data: WaterParameter[]
  species?: Species
  pondName: string
}

export function WaterParamsChart({ data, species, pondName }: WaterParamsChartProps) {
  // Sắp xếp theo thời gian tăng dần (trái -> phải) để biểu đồ hiển thị đúng xu hướng
  const sorted = [...data].sort(
    (a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime()
  )

  const chartData = sorted.map((param) => {
    const dt = new Date(param.measuredAt)
    return {
      date: dt.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      pH: Number(param.ph?.toFixed?.(2) ?? param.ph),
      DO: Number(param.dissolvedOxygen?.toFixed?.(2) ?? param.dissolvedOxygen),
      'Nhiệt độ': Number(param.temperature?.toFixed?.(1) ?? param.temperature),
    }
  })

  const handleExport = () => {
    exportWaterParametersToExcel(sorted, pondName)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Biểu đồ môi trường nước (IoT &amp; Nhật ký)</CardTitle>
            <CardDescription>
              Diễn biến pH, Oxy hòa tan (DO) và nhiệt độ thực tế tại ao ({sorted.length} mẫu đo)
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={sorted.length === 0}
          >
            <FileDown className="mr-2 h-4 w-4" />
            Xuất Excel
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="h-[320px] flex items-center justify-center text-sm text-muted-foreground">
            Chưa có dữ liệu cảm biến IoT hoặc nhật ký đo nước cho ao này.
          </div>
        ) : (
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  className="text-xs"
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                />
                <YAxis
                  yAxisId="left"
                  className="text-xs"
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                  domain={[0, 14]}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  className="text-xs"
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                  domain={[15, 40]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Legend />
                {species && (
                  <>
                    <ReferenceLine
                      y={species.phMin}
                      yAxisId="left"
                      stroke="hsl(var(--destructive))"
                      strokeDasharray="5 5"
                      label={{ value: 'pH min', fill: 'hsl(var(--destructive))', fontSize: 10 }}
                    />
                    <ReferenceLine
                      y={species.phMax}
                      yAxisId="left"
                      stroke="hsl(var(--destructive))"
                      strokeDasharray="5 5"
                      label={{ value: 'pH max', fill: 'hsl(var(--destructive))', fontSize: 10 }}
                    />
                  </>
                )}
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="pH"
                  stroke="hsl(var(--chart-1))"
                  strokeWidth={2}
                  dot={chartData.length <= 25}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="DO"
                  stroke="hsl(var(--chart-2))"
                  strokeWidth={2}
                  dot={chartData.length <= 25}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="Nhiệt độ"
                  stroke="hsl(var(--chart-4))"
                  strokeWidth={2}
                  dot={chartData.length <= 25}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
