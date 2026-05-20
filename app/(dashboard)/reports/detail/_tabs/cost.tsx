'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { format } from 'date-fns'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

function normalizeText(input: string) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function CostReportTab({ data, year }: { data: any; year: number }) {
  const { harvests, batches, ponds, feedingLogs, treatments, feedTypes, medicines, species } = data

  // Helper: lấy deliveryDate của batch tương ứng, fallback về harvestDate
  const getReportDate = (h: any) => {
    const batch = (batches || []).find((b: any) => (b.harvestId || b.harvest_id) === h.id)
    if (batch && (batch.deliveryDate || batch.delivery_date)) {
      return new Date(batch.deliveryDate || batch.delivery_date)
    }
    return new Date(h.harvestDate || h.harvest_date)
  }

  const { chartData, tableData, summary } = useMemo(() => {
    const feedTypeMap = new Map<string, number>(
      feedTypes.map((f: any) => [normalizeText(f.name), Number(f.price) || 0])
    )
    const knownPrices = Array.from(feedTypeMap.values()).filter((p) => p > 0)
    const avgFeedPrice = knownPrices.length > 0 ? knownPrices.reduce((a, b) => a + b, 0) / knownPrices.length : 0

    // Medicine map
    const medicineMap = new Map(
      medicines.map((m: any) => [normalizeText(m.name), 150000] as const) // mock price for medicine if missing
    )

    const harvestedThisYear = harvests.filter((h: any) => getReportDate(h).getFullYear() === year)

    let totalFeedCost = 0
    let totalMedicineCost = 0
    let totalSeedCost = 0
    let totalProduction = 0

    const tData = harvestedThisYear.map((h: any) => {
      const pond = ponds.find((p: any) => p.id === (h.pondId || h.pond_id))
      // Ưu tiên species đã join sẵn trong pond (tránh bị mất do dedup theo tên)
      const pSpecies = pond?.species ?? (pond ? species.find((s: any) => s.id === (pond.speciesId || pond.species_id)) : null)
      
      let pondFeedCost = 0
      let pondMedicineCost = 0
      let pondSeedCost = 0

      if (pond && pond.stockingDate) {
        const startDate = new Date(pond.stockingDate || pond.stocking_date)
        const endDate = new Date(h.harvestDate || h.harvest_date)

        // Seed cost
        const seedQuantity = pond.stockingQuantity || pond.stocking_quantity || 0
        pondSeedCost = seedQuantity * 150 // Mock 150 VND per seed

        // Feed cost
        const logs = feedingLogs.filter((log: any) => {
          const d = new Date(log.loggedAt || log.logged_at)
          return log.pondId === pond.id && d >= startDate && d <= endDate
        })

        pondFeedCost = logs.reduce((sum: number, log: any) => {
          const name = normalizeText(log.feedType || log.feed_type || '')
          const price = Number(feedTypeMap.get(name)) || avgFeedPrice
          return sum + (Number(log.amount) || 0) * price
        }, 0)

        // Medicine cost
        const pondTreatments = treatments.filter((t: any) => {
          const d = new Date(t.startDate || t.start_date)
          return t.pondId === pond.id && d >= startDate && d <= endDate
        })

        pondMedicineCost = pondTreatments.reduce((sum: number, t: any) => {
          // Assume dosage is string, we'll just mock a fixed cost per treatment for now
          // or derive from dosage if we parse it. Let's just say each treatment event costs 500k
          return sum + 500000 
        }, 0)
      }

      const totalPondCost = pondFeedCost + pondMedicineCost + pondSeedCost
      const weight = h.totalWeight || h.total_weight || 0

      totalFeedCost += pondFeedCost
      totalMedicineCost += pondMedicineCost
      totalSeedCost += pondSeedCost
      totalProduction += weight

      return {
        id: h.id,
        date: getReportDate(h),        // tháng theo deliveryDate
        harvestDate: new Date(h.harvestDate || h.harvest_date),
        pondName: pond?.name || 'Unknown',
        speciesName: pSpecies?.name || 'Unknown',
        weight,
        feedCost: pondFeedCost,
        medicineCost: pondMedicineCost,
        seedCost: pondSeedCost,
        totalCost: totalPondCost,
        costPerKg: weight > 0 ? Math.round(totalPondCost / weight) : 0
      }
    }).sort((a: any, b: any) => b.date.getTime() - a.date.getTime())

    const cData = [
      { name: 'Thức ăn', value: totalFeedCost },
      { name: 'Thuốc/Hóa chất', value: totalMedicineCost },
      { name: 'Con giống', value: totalSeedCost },
    ].filter(item => item.value > 0)

    return {
      chartData: cData,
      tableData: tData,
      summary: {
        totalCost: totalFeedCost + totalMedicineCost + totalSeedCost,
        totalProduction,
        avgCostPerKg: totalProduction > 0 ? Math.round((totalFeedCost + totalMedicineCost + totalSeedCost) / totalProduction) : 0
      }
    }
  }, [harvests, batches, ponds, feedingLogs, treatments, feedTypes, medicines, species, year])

  const formatVnd = (value: number) => {
    return `${Math.round(value).toLocaleString('vi-VN')} đ`
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Cơ cấu Chi phí</CardTitle>
            <CardDescription>Tỷ trọng các loại chi phí năm {year}</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <div className="h-[300px] w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatVnd(value)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  Chưa có dữ liệu chi phí
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Chỉ số Giá vốn (COGS)</CardTitle>
            <CardDescription>Phân tích giá vốn hàng bán trung bình</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2 rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Tổng chi phí giá vốn</p>
                <p className="text-2xl font-bold text-destructive">
                  {formatVnd(summary.totalCost)}
                </p>
              </div>
              <div className="space-y-2 rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Tổng sản lượng</p>
                <p className="text-2xl font-bold">
                  {summary.totalProduction.toLocaleString('vi-VN')} kg
                </p>
              </div>
              <div className="space-y-2 rounded-lg border p-4 sm:col-span-2 lg:col-span-1">
                <p className="text-sm text-muted-foreground">Chi phí trung bình / kg</p>
                <p className="text-2xl font-bold text-primary">
                  {formatVnd(summary.avgCostPerKg)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Chi tiết Chi phí từng Ao</CardTitle>
          <CardDescription>Bảng thống kê chi phí chi tiết của các ao đã thu hoạch</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ao nuôi</TableHead>
                <TableHead>Ngày thu</TableHead>
                <TableHead className="text-right">Sản lượng (kg)</TableHead>
                <TableHead className="text-right">CP Giống</TableHead>
                <TableHead className="text-right">CP Thức ăn</TableHead>
                <TableHead className="text-right">CP Thuốc</TableHead>
                <TableHead className="text-right font-bold">Tổng chi phí</TableHead>
                <TableHead className="text-right font-bold text-primary">Giá vốn / kg</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableData.map((row: any) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.pondName}</TableCell>
                  <TableCell>{format(row.date, 'dd/MM/yyyy')}</TableCell>
                  <TableCell className="text-right">{row.weight.toLocaleString('vi-VN')}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{formatVnd(row.seedCost)}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{formatVnd(row.feedCost)}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{formatVnd(row.medicineCost)}</TableCell>
                  <TableCell className="text-right font-bold text-destructive">
                    {formatVnd(row.totalCost)}
                  </TableCell>
                  <TableCell className="text-right font-bold text-primary">
                    {formatVnd(row.costPerKg)}
                  </TableCell>
                </TableRow>
              ))}
              {tableData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                    Chưa có dữ liệu cho năm {year}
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
