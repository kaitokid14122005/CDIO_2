'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Line, LineChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { format } from 'date-fns'

export function RevenueReportTab({ data, year }: { data: any; year: number }) {
  const { harvests, batches, ponds, species } = data
  const tableData = useMemo(() => {
    return batches
      .map((b: any) => {
        const harvest = harvests.find((h: any) => h.id === (b.harvestId || b.harvest_id))
        return {
          ...b,
          harvest,
        }
      })
      // Lọc theo deliveryDate của lô hàng (không phải harvestDate)
      .filter((b: any) => b.harvest && new Date(b.deliveryDate || b.delivery_date).getFullYear() === year)
      .map((b: any) => {
        const pond = ponds.find((p: any) => p.id === (b.harvest.pondId || b.harvest.pond_id))
        // Ưu tiên species đã join sẵn trong pond (tránh bị mất do dedup theo tên)
        const pondSpecies = pond?.species ?? (pond ? species.find((s: any) => s.id === pond.speciesId || s.id === pond.species_id) : null)
        
        const weight = b.harvest.totalWeight || b.harvest.total_weight || 0
        const unitPrice = b.unitPrice || b.unit_price || 120000
        const revenue = weight * unitPrice

        return {
          id: b.id,
          batchCode: b.batchCode || b.batch_code,
          customerName: b.customerName || b.customer_name,
          deliveryDate: new Date(b.deliveryDate || b.delivery_date),
          pondName: pond?.name || 'Unknown',
          speciesName: pondSpecies?.name || 'Unknown',
          weight,
          revenue,
          harvestDate: new Date(b.harvest.harvestDate || b.harvest.harvest_date)
        }
      })
      .sort((a: any, b: any) => b.deliveryDate.getTime() - a.deliveryDate.getTime())
  }, [batches, harvests, ponds, species, year])

  const chartData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      name: `Tháng ${i + 1}`,
      revenue: 0,
    }))

    // Tổng hợp doanh thu theo tháng GIAO HÀNG (deliveryDate)
    tableData.forEach((row: any) => {
      const month = row.deliveryDate.getMonth()
      months[month].revenue += row.revenue
    })

    return months
  }, [tableData])

  const topCustomers = useMemo(() => {
    const map = new Map<string, number>()
    tableData.forEach((row: any) => {
      const current = map.get(row.customerName) || 0
      map.set(row.customerName, current + row.revenue)
    })
    return Array.from(map.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
  }, [tableData])

  const formatVnd = (value: number) => {
    return `${Math.round(value).toLocaleString('vi-VN')} đ`
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Doanh thu năm {year}</CardTitle>
          <CardDescription>Xu hướng doanh thu qua các tháng</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(value) => `${value / 1000000}tr`} />
                <Tooltip
                  formatter={(value: number) => [formatVnd(value), 'Doanh thu']}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Doanh thu (VNĐ)"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Chi tiết các lô hàng xuất bán</CardTitle>
            <CardDescription>Danh sách lô hàng và doanh thu tương ứng</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã lô</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Ngày giao</TableHead>
                  <TableHead className="text-right">Khối lượng (kg)</TableHead>
                  <TableHead className="text-right">Doanh thu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableData.map((row: any) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono text-sm font-medium">{row.batchCode}</TableCell>
                    <TableCell>{row.customerName}</TableCell>
                    <TableCell>{format(row.deliveryDate, 'dd/MM/yyyy')}</TableCell>
                    <TableCell className="text-right">{row.weight.toLocaleString('vi-VN')}</TableCell>
                    <TableCell className="text-right font-bold text-success">
                      {formatVnd(row.revenue)}
                    </TableCell>
                  </TableRow>
                ))}
                {tableData.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                      Chưa có lô hàng xuất bán nào trong năm {year}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Khách hàng</CardTitle>
            <CardDescription>Khách hàng mang lại doanh thu cao nhất</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topCustomers.map((customer, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none">{customer.name}</p>
                    <p className="text-xs text-muted-foreground">Khách hàng thứ {i + 1}</p>
                  </div>
                  <div className="font-bold text-success text-sm">
                    {formatVnd(customer.total)}
                  </div>
                </div>
              ))}
              {topCustomers.length === 0 && (
                <p className="text-sm text-center text-muted-foreground py-4">Chưa có dữ liệu</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
