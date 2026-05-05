'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { ChartDataPoint } from '@/models/types'

interface ProductionChartProps {
  data: ChartDataPoint[]
}

export function ProductionChart({ data }: ProductionChartProps) {
  const now = new Date()
  const endLabel = `Tháng ${now.getMonth() + 1}/${now.getFullYear()}`
  const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1)
  const startLabel = `Tháng ${startDate.getMonth() + 1}/${startDate.getFullYear()}`

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sản lượng 6 tháng gần nhất</CardTitle>
        <CardDescription>Từ {startLabel} đến {endLabel} — thống kê sản lượng thu hoạch (kg)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))' }}
                formatter={(value: number) => [`${value.toLocaleString()} kg`, 'Sản lượng']}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
