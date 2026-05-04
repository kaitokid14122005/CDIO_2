'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AlertCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export function InventoryReportTab({ data }: { data: any }) {
  const { inventoryTransactions, feedTypes, medicines, feedingLogs, treatments } = data

  const tableData = useMemo(() => {
    // 1. Calculate total IN from inventory_transactions
    const stockIn = new Map<string, number>()
    inventoryTransactions.forEach((tx: any) => {
      if (tx.transactionType === 'in' || tx.transaction_type === 'in') {
        const key = `${tx.itemType || tx.item_type}_${tx.itemId || tx.item_id}`
        const current = stockIn.get(key) || 0
        stockIn.set(key, current + (tx.quantity || 0))
      }
    })

    // 2. Calculate total OUT from feedingLogs and treatments
    // We assume feedingLogs match feedTypes by name right now in this app, but if we had IDs it would be better.
    // Let's match feedingLogs by name to feedTypes id
    const feedTypeMap = new Map<string, any>(feedTypes.map((f: any) => [f.name.toLowerCase().trim(), f]))
    
    const stockOut = new Map<string, number>()
    
    feedingLogs.forEach((log: any) => {
      const feedName = (log.feedType || log.feed_type || '').toLowerCase().trim()
      const feed = feedTypeMap.get(feedName)
      if (feed) {
        const key = `feed_${feed.id}`
        const current = stockOut.get(key) || 0
        stockOut.set(key, current + (Number(log.amount) || 0))
      }
    })

    // For treatments, we don't have explicit quantities in the schema easily parsable, 
    // but let's assume we extract it if possible, or we just leave it 0 for mock purposes if it's text dosage.
    // We'll just display feeds for now and medicines with 0 out if we can't parse it.
    
    // 3. Combine into final list
    const items: any[] = []

    feedTypes.forEach((feed: any) => {
      const key = `feed_${feed.id}`
      const totalIn = stockIn.get(key) || 0
      const totalOut = stockOut.get(key) || 0
      const current = totalIn - totalOut

      items.push({
        id: feed.id,
        type: 'Thức ăn',
        name: feed.name,
        unit: 'kg',
        totalIn,
        totalOut,
        currentStock: current,
        status: current < 500 && current >= 0 ? 'warning' : current < 0 ? 'error' : 'ok'
      })
    })

    medicines.forEach((med: any) => {
      const key = `medicine_${med.id}`
      const totalIn = stockIn.get(key) || 0
      const totalOut = stockOut.get(key) || 0 // Currently not calculated perfectly
      const current = totalIn - totalOut

      items.push({
        id: med.id,
        type: 'Thuốc/Hóa chất',
        name: med.name,
        unit: 'Đơn vị',
        totalIn,
        totalOut,
        currentStock: current,
        status: current < 50 && current >= 0 ? 'warning' : current < 0 ? 'error' : 'ok'
      })
    })

    return items.sort((a, b) => a.currentStock - b.currentStock)
  }, [inventoryTransactions, feedTypes, medicines, feedingLogs])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Báo cáo Tồn kho Tức thời</CardTitle>
          <CardDescription>
            Kiểm soát lượng vật tư nhập, xuất và tồn kho hiện tại
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Loại</TableHead>
                <TableHead>Tên vật tư</TableHead>
                <TableHead className="text-right">Tổng nhập</TableHead>
                <TableHead className="text-right">Tổng xuất</TableHead>
                <TableHead className="text-right">Tồn kho hiện tại</TableHead>
                <TableHead className="text-center">Trạng thái</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableData.map((row: any) => (
                <TableRow key={row.id}>
                  <TableCell>{row.type}</TableCell>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {row.totalIn.toLocaleString('vi-VN')} {row.unit}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {row.totalOut.toLocaleString('vi-VN')} {row.unit}
                  </TableCell>
                  <TableCell className={`text-right font-bold ${row.status === 'error' ? 'text-destructive' : ''}`}>
                    {row.currentStock.toLocaleString('vi-VN')} {row.unit}
                  </TableCell>
                  <TableCell className="text-center">
                    {row.status === 'ok' && (
                      <Badge variant="outline" className="text-success border-success">An toàn</Badge>
                    )}
                    {row.status === 'warning' && (
                      <Badge variant="outline" className="text-warning border-warning">Sắp hết</Badge>
                    )}
                    {row.status === 'error' && (
                      <Badge variant="destructive" className="flex items-center gap-1 mx-auto w-fit">
                        <AlertCircle className="h-3 w-3" /> Âm kho
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {tableData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                    Chưa có dữ liệu tồn kho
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
