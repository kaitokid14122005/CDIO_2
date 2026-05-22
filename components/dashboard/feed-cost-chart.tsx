'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { ChartDataPoint } from '@/models/types'

interface FeedCostChartProps {
  data: ChartDataPoint[]
}

export function FeedCostChart({ data }: FeedCostChartProps) {
  const now = new Date()
  const endLabel = `Tháng ${now.getMonth() + 1}/${now.getFullYear()}`
  const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1)
  const startLabel = `Tháng ${startDate.getMonth() + 1}/${startDate.getFullYear()}`

  return (
    <Card>
      <CardHeader>
        <CardTitle>Chi phí thức ăn</CardTitle>
        <CardDescription>Từ {startLabel} đến {endLabel} — thống kê chi phí thức ăn (VND)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(value) => `${(value / 1000000).toFixed(0)}M`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))' }}
                formatter={(value: number) => [
                  `${value.toLocaleString()} VND`,
                  'Chi phí',
                ]}
              />
              <Bar
                dataKey="value"
                fill="hsl(var(--secondary))"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
