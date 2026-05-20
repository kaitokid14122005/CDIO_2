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
  const chartData = data.map((param) => ({
    date: new Date(param.measuredAt).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
    }),
    pH: param.ph,
    DO: param.dissolvedOxygen,
    'Nhiệt độ': param.temperature,
    ...param,
  }))

  const handleExport = () => {
    exportWaterParametersToExcel(data, pondName)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Lịch sử thông số nước</CardTitle>
            <CardDescription>
              Biểu đồ thông số pH, DO, nhiệt độ từ khi bắt đầu thả nuôi
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <FileDown className="mr-2 h-4 w-4" />
            Xuất Excel
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                yAxisId="left"
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                domain={[6, 10]}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                domain={[0, 40]}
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
                    label={{ value: `pH min`, fill: 'hsl(var(--destructive))', fontSize: 10 }}
                  />
                  <ReferenceLine
                    y={species.phMax}
                    yAxisId="left"
                    stroke="hsl(var(--destructive))"
                    strokeDasharray="5 5"
                    label={{ value: `pH max`, fill: 'hsl(var(--destructive))', fontSize: 10 }}
                  />
                </>
              )}
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="pH"
                stroke="hsl(var(--chart-1))"
                strokeWidth={2}
                dot={{ fill: 'hsl(var(--chart-1))' }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="DO"
                stroke="hsl(var(--chart-2))"
                strokeWidth={2}
                dot={{ fill: 'hsl(var(--chart-2))' }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="Nhiệt độ"
                stroke="hsl(var(--chart-4))"
                strokeWidth={2}
                dot={{ fill: 'hsl(var(--chart-4))' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
