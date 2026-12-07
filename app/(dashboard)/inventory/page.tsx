'use client'

import { useState, useEffect, useMemo } from 'react'
import { Plus, ArrowUpDown, Package, History, Loader2, FileDown } from 'lucide-react'
import { exportToExcel } from '@/services/export'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { ApiService } from '@/services/api'
import { InventoryRepository } from '@/repositories/inventory.repository'
import { formatDate } from '@/lib/formatters'
import type { InventoryTransaction, FeedType, Medicine } from '@/models/types'

export default function InventoryPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([])
  const [feedTypes, setFeedTypes] = useState<FeedType[]>([])
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [feedingLogs, setFeedingLogs] = useState<any[]>([])
  
  // Form state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [transactionMode, setTransactionMode] = useState<'in' | 'out'>('in')
  const [itemType, setItemType] = useState<'feed' | 'medicine'>('feed')
  const [itemId, setItemId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [txs, feeds, meds, logs] = await Promise.all([
        InventoryRepository.findAll(),
        ApiService.getFeedTypes(),
        ApiService.getMedicines(),
        // Get all feeding logs to calculate stock out
        ApiService.getDetailedReportData().then(d => d.feedingLogs)
      ])
      setTransactions(txs)
      setFeedTypes(feeds)
      setMedicines(meds)
      setFeedingLogs(logs)
    } catch (error) {
      console.error('Failed to load inventory data:', error)
      toast.error('Không thể tải dữ liệu kho')
    } finally {
      setLoading(false)
    }
  }

  const stockSummary = useMemo(() => {
    const inMap = new Map<string, number>()
    const outMap = new Map<string, number>()
    transactions.forEach(tx => {
      const key = `${tx.itemType}_${tx.itemId}`
      if (tx.transactionType === 'in') {
        inMap.set(key, (inMap.get(key) || 0) + Number(tx.quantity || 0))
      } else if (tx.transactionType === 'out') {
        outMap.set(key, (outMap.get(key) || 0) + Number(tx.quantity || 0))
      }
    })

    feedingLogs.forEach(log => {
      const feed = feedTypes.find(f => f.name.toLowerCase().trim() === (log.feedType || '').toLowerCase().trim())
      if (feed) {
        const key = `feed_${feed.id}`
        outMap.set(key, (outMap.get(key) || 0) + Number(log.amount || 0))
      }
    })

    const items: any[] = []
    
    feedTypes.forEach(f => {
      const key = `feed_${f.id}`
      const totalIn = inMap.get(key) || 0
      const totalOut = outMap.get(key) || 0
      items.push({
        id: f.id,
        type: 'Thức ăn',
        name: f.name,
        unit: 'kg',
        totalIn,
        totalOut,
        current: totalIn - totalOut,
        min: 500
      })
    })

    medicines.forEach(m => {
      const key = `medicine_${m.id}`
      const totalIn = inMap.get(key) || 0
      const totalOut = outMap.get(key) || 0
      items.push({
        id: m.id,
        type: 'Thuốc/Hóa chất',
        name: m.name,
        unit: 'Đơn vị',
        totalIn,
        totalOut,
        current: totalIn - totalOut,
        min: 50
      })
    })

    return items
  }, [transactions, feedTypes, medicines, feedingLogs])

  const handleItemChange = (id: string) => {
    setItemId(id)
  }

  const handleSave = async () => {
    if (!itemId || !quantity || Number(quantity) <= 0) {
      toast.error('Vui lòng chọn vật tư và nhập số lượng hợp lệ')
      return
    }

    if (transactionMode === 'out') {
      const existing = stockSummary.find((i) => i.id === itemId)
      if (existing && Number(quantity) > existing.current) {
        toast.error(`Số lượng xuất vượt quá tồn kho hiện tại (${existing.current} ${existing.unit})`)
        return
      }
    }

    try {
      setSaving(true)
      
      // Get price from master data
      let price = 0
      if (itemType === 'feed') {
        price = feedTypes.find(f => f.id === itemId)?.price || 0
      } else {
        price = medicines.find(m => m.id === itemId)?.price || 0
      }

      await InventoryRepository.create({
        itemType,
        itemId,
        transactionType: transactionMode,
        quantity: Number(quantity),
        unitPrice: price,
        notes,
        transactionDate: new Date(),
      })
      toast.success(transactionMode === 'in' ? 'Nhập kho thành công' : 'Xuất kho thành công')
      setDialogOpen(false)
      // Reset form
      setItemId('')
      setQuantity('')
      setNotes('')
      loadData()
    } catch (error) {
      console.error('Failed to save transaction:', error)
      toast.error('Lỗi khi lưu giao dịch')
    } finally {
      setSaving(false)
    }
  }

  const getItemName = (type: string, id: string) => {
    if (type === 'feed') return feedTypes.find(f => f.id === id)?.name || id
    return medicines.find(m => m.id === id)?.name || id
  }

  const getItemPrice = (type: string, id: string) => {
    if (type === 'feed') return feedTypes.find(f => f.id === id)?.price || 0
    return medicines.find(m => m.id === id)?.price || 0
  }

  if (loading) {
    return <div className="flex h-96 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kho vật tư</h1>
          <p className="text-muted-foreground">Quản lý nhập xuất và tồn kho thức ăn, thuốc</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() =>
              exportToExcel(
                stockSummary.map((i) => ({
                  Loai: i.type,
                  'Ten Vat Tu': i.name,
                  'Tong Nhap': i.totalIn,
                  'Tong Xuat': i.totalOut,
                  'Ton Kho': i.current,
                  'Don Vi': i.unit,
                })),
                'ton-kho-vat-tu',
                'Ton Kho'
              )
            }
          >
            <FileDown className="mr-2 h-4 w-4" />
            Xuất Excel
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setTransactionMode('out')
              setDialogOpen(true)
            }}
          >
            <ArrowUpDown className="mr-2 h-4 w-4" />
            Xuất kho vật tư
          </Button>
          <Button
            onClick={() => {
              setTransactionMode('in')
              setDialogOpen(true)
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Nhập kho mới
          </Button>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {transactionMode === 'in' ? 'Phiếu nhập kho' : 'Phiếu xuất kho sử dụng'}
              </DialogTitle>
              <DialogDescription>
                {transactionMode === 'in'
                  ? 'Ghi nhận vật tư mới nhập vào kho'
                  : 'Ghi nhận xuất thuốc, hóa chất hoặc thức ăn ra khỏi kho'}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label>Loại phiếu</Label>
                  <Select value={transactionMode} onValueChange={(v: any) => setTransactionMode(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in">Nhập kho (+)</SelectItem>
                      <SelectItem value="out">Xuất kho (-)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Loại vật tư</Label>
                  <Select value={itemType} onValueChange={(v: any) => { setItemType(v); setItemId('') }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="feed">Thức ăn</SelectItem>
                      <SelectItem value="medicine">Thuốc / Hóa chất</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Tên vật tư *</Label>
                <Select value={itemId} onValueChange={handleItemChange}>
                  <SelectTrigger><SelectValue placeholder="Chọn vật tư" /></SelectTrigger>
                  <SelectContent>
                    {itemType === 'feed' ? (
                      feedTypes.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)
                    ) : (
                      medicines.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Số lượng nhập *</Label>
                <Input type="number" placeholder="0" value={quantity} onChange={e => setQuantity(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Ghi chú</Label>
                <Input placeholder="Nhà cung cấp, số lô..." value={notes} onChange={e => setNotes(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {transactionMode === 'in' ? 'Xác nhận nhập' : 'Xác nhận xuất'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="stock" className="space-y-4">
        <TabsList>
          <TabsTrigger value="stock" className="gap-2"><Package className="h-4 w-4" />Tồn kho hiện tại</TabsTrigger>
          <TabsTrigger value="history" className="gap-2"><History className="h-4 w-4" />Lịch sử nhập kho</TabsTrigger>
        </TabsList>

        <TabsContent value="stock">
          <Card>
            <CardHeader>
              <CardTitle>Bảng kê tồn kho</CardTitle>
              <CardDescription>Số liệu tổng hợp từ các phiếu nhập và nhật ký sử dụng</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Loại</TableHead>
                    <TableHead>Tên vật tư</TableHead>
                    <TableHead className="text-right">Tổng nhập</TableHead>
                    <TableHead className="text-right">Tổng xuất</TableHead>
                    <TableHead className="text-right">Tồn kho</TableHead>
                    <TableHead className="text-center">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockSummary.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-muted-foreground">{item.type}</TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-right">{item.totalIn.toLocaleString()} {item.unit}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{item.totalOut.toLocaleString()} {item.unit}</TableCell>
                      <TableCell className={`text-right font-bold ${item.current < 0 ? 'text-destructive' : ''}`}>
                        {item.current.toLocaleString()} {item.unit}
                      </TableCell>
                      <TableCell className="text-center">
                        {item.current <= 0 ? (
                          <Badge variant="destructive">Hết hàng</Badge>
                        ) : item.current < item.min ? (
                          <Badge variant="outline" className="text-warning border-warning">Sắp hết</Badge>
                        ) : (
                          <Badge variant="outline" className="text-success border-success">An toàn</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Lịch sử giao dịch</CardTitle>
              <CardDescription>Danh sách các phiếu nhập kho đã thực hiện</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ngày nhập</TableHead>
                    <TableHead>Vật tư</TableHead>
                    <TableHead className="text-right">Số lượng</TableHead>
                    <TableHead className="text-right">Đơn giá</TableHead>
                    <TableHead className="text-right">Thành tiền</TableHead>
                    <TableHead>Ghi chú</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell>{formatDate(tx.transactionDate)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{getItemName(tx.itemType, tx.itemId)}</span>
                          <span className="text-xs text-muted-foreground">{tx.itemType === 'feed' ? 'Thức ăn' : 'Thuốc'}</span>
                        </div>
                      </TableCell>
                      <TableCell
                        className={`text-right font-medium ${
                          tx.transactionType === 'out' ? 'text-destructive' : 'text-success'
                        }`}
                      >
                        {tx.transactionType === 'out' ? '-' : '+'}
                        {tx.quantity.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">{getItemPrice(tx.itemType, tx.itemId).toLocaleString()} đ</TableCell>
                      <TableCell className="text-right">{(tx.quantity * getItemPrice(tx.itemType, tx.itemId)).toLocaleString()} đ</TableCell>
                      <TableCell className="text-muted-foreground max-w-[200px] truncate">{tx.notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {transactions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                        Chưa có lịch sử nhập kho
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
