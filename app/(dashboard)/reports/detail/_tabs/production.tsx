'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { format } from 'date-fns'

export function ProductionReportTab({ data, year }: { data: any; year: number }) {
  const { harvests, batches, ponds, species } = data

  // Helper: lấy deliveryDate của batch tương ứng, fallback về harvestDate
  const getReportDate = (h: any) => {
    const batch = (batches || []).find((b: any) => (b.harvestId || b.harvest_id) === h.id)
    if (batch && (batch.deliveryDate || batch.delivery_date)) {
      return new Date(batch.deliveryDate || batch.delivery_date)
    }
    return new Date(h.harvestDate || h.harvest_date)
  }

  const chartData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      name: `Tháng ${i + 1}`,
      production: 0,
    }))

    harvests.forEach((h: any) => {
      const date = getReportDate(h)
      if (date.getFullYear() === year) {
        const month = date.getMonth()
        months[month].production += h.totalWeight || h.total_weight || 0
      }
    })

    return months
  }, [harvests, batches, year])

  const tableData = useMemo(() => {
    return harvests
      .filter((h: any) => getReportDate(h).getFullYear() === year)
      .map((h: any) => {
        const pond = ponds.find((p: any) => p.id === (h.pondId || h.pond_id))
        // Ưu tiên species đã join sẵn trong pond (tránh bị mất do dedup theo tên)
        const pondSpecies = pond?.species ?? (pond ? species.find((s: any) => s.id === pond.speciesId || s.id === pond.species_id) : null)
        
        let daysInCulture = 0
        if (pond && pond.stockingDate) {
          const start = new Date(pond.stockingDate || pond.stocking_date)
          const end = new Date(h.harvestDate || h.harvest_date)
          daysInCulture = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
        }

        return {
          id: h.id,
          date: getReportDate(h),         // ngày giao hàng (deliveryDate) để hiển thị đúng tháng
          harvestDate: new Date(h.harvestDate || h.harvest_date),
          pondName: pond?.name || 'Unknown',
          speciesName: pondSpecies?.name || 'Unknown',
          weight: h.totalWeight || h.total_weight || 0,
          survivalRate: h.survivalRate || h.survival_rate || 0,
          fcr: h.fcr || 0,
          size: h.averageSize || h.average_size || 0,
          daysInCulture,
        }
      })
      .sort((a: any, b: any) => b.date.getTime() - a.date.getTime())
  }, [harvests, batches, ponds, species, year])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Sản lượng thu hoạch năm {year}</CardTitle>
          <CardDescription>Biểu đồ tổng sản lượng (kg) theo từng tháng</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip
                  formatter={(value: number) => [`${value.toLocaleString('vi-VN')} kg`, 'Sản lượng']}
                />
                <Legend />
                <Bar dataKey="production" name="Sản lượng (kg)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Chi tiết các đợt thu hoạch</CardTitle>
          <CardDescription>Hiệu quả nuôi trồng của từng ao trong năm {year}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ngày thu</TableHead>
                <TableHead>Ao nuôi</TableHead>
                <TableHead>Giống</TableHead>
                <TableHead className="text-right">Thời gian nuôi</TableHead>
                <TableHead className="text-right">Kích cỡ (con/kg)</TableHead>
                <TableHead className="text-right">Tỷ lệ sống (%)</TableHead>
                <TableHead className="text-right">FCR</TableHead>
                <TableHead className="text-right">Sản lượng (kg)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableData.map((row: any) => (
                <TableRow key={row.id}>
                  <TableCell>{format(row.date, 'dd/MM/yyyy')}</TableCell>
                  <TableCell className="font-medium">{row.pondName}</TableCell>
                  <TableCell>{row.speciesName}</TableCell>
                  <TableCell className="text-right">{row.daysInCulture} ngày</TableCell>
                  <TableCell className="text-right">{row.size}</TableCell>
                  <TableCell className="text-right">{row.survivalRate}%</TableCell>
                  <TableCell className="text-right">{row.fcr.toFixed(2)}</TableCell>
                  <TableCell className="text-right font-bold text-primary">
                    {row.weight.toLocaleString('vi-VN')}
                  </TableCell>
                </TableRow>
              ))}
              {tableData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                    Chưa có đợt thu hoạch nào trong năm {year}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
