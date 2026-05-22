'use client'

// ============================================
// VIEW: Harvest Page (Thin Shell)
// ============================================

import { FileDown, Plus, QrCode, Download, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useHarvest } from '@/hooks/use-harvest'
import { formatDate } from '@/lib/formatters'
import { formatPondLabel } from '@/utils/pond-label'
import { DatePicker } from '@/components/ui/date-picker'

export default function HarvestPage() {
  const today = new Date()
  const {
    loading, harvests, batches, ponds,
    selectedHarvest, newBatch,
    draftCustomerName, setDraftCustomerName,
    draftDeliveryDate, setDraftDeliveryDate,
    draftUnitPrice, setDraftUnitPrice,
    draftPondId, setDraftPondId,
    draftHarvestDate, setDraftHarvestDate,
    draftWeight, setDraftWeight,
    draftSize, setDraftSize,
    draftSurvivalRate, setDraftSurvivalRate,
    draftFcr, setDraftFcr,
    draftQuality, setDraftQuality,
    harvestDialogOpen, setHarvestDialogOpen,
    batchDialogOpen, setBatchDialogOpen,
    qrDialogOpen, setQrDialogOpen,
    handleOpenBatchDialog, handleCreateBatch,
    handleCreateHarvest,
    handleExportHarvests, handleExportBatches,
  } = useHarvest()

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Thu hoạch &amp; Lô hàng</h1>
          <p className="text-muted-foreground">Quản lý thu hoạch và tạo lô hàng truy xuất nguồn gốc</p>
        </div>
        <Dialog open={harvestDialogOpen} onOpenChange={setHarvestDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />Tạo thu hoạch</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Tạo sự kiện thu hoạch</DialogTitle>
              <DialogDescription>Nhập thông tin thu hoạch từ ao nuôi</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="pond">Ao</Label>
                <Select value={draftPondId} onValueChange={setDraftPondId}>
                  <SelectTrigger><SelectValue placeholder="Chọn ao" /></SelectTrigger>
                  <SelectContent>
                    {ponds.map((pond) => (
                      <SelectItem key={pond.id} value={pond.id}>{pond.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Ngày thu hoạch</Label>
                <DatePicker date={draftHarvestDate} setDate={setDraftHarvestDate} fromDate={today} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="weight">Khối lượng (kg)</Label>
                  <Input 
                    id="weight" 
                    type="number" 
                    placeholder="0" 
                    value={draftWeight}
                    onChange={(e) => setDraftWeight(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="size">Kích cỡ (con/kg)</Label>
                  <Input 
                    id="size" 
                    type="number" 
                    placeholder="30" 
                    value={draftSize}
                    onChange={(e) => setDraftSize(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="survival-rate">Tỉ lệ sống (%)</Label>
                  <Input
                    id="survival-rate"
                    type="number"
                    min="0" max="100"
                    placeholder="85"
                    value={draftSurvivalRate}
                    onChange={(e) => setDraftSurvivalRate(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="fcr">FCR (hệ số thức ăn)</Label>
                  <Input
                    id="fcr"
                    type="number"
                    step="0.01" min="0"
                    placeholder="1.20"
                    value={draftFcr}
                    onChange={(e) => setDraftFcr(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="quality">Ghi chú chất lượng</Label>
                <Textarea 
                  id="quality" 
                  placeholder="Nhập ghi chú" 
                  value={draftQuality}
                  onChange={(e) => setDraftQuality(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setHarvestDialogOpen(false)}>Hủy</Button>
              <Button onClick={handleCreateHarvest}>Lưu</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Danh sách thu hoạch</CardTitle>
                <CardDescription>Tất cả các đợt thu hoạch</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={handleExportHarvests}>
                <FileDown className="mr-2 h-4 w-4" />Xuất Excel
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Ao</TableHead>
                  <TableHead className="text-right">KL (kg)</TableHead>
                  <TableHead className="text-right">FCR</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {harvests.map((harvest) => (
                  <TableRow key={harvest.id}>
                    <TableCell>{formatDate(harvest.harvestDate)}</TableCell>
                    <TableCell>
                      {formatPondLabel({ pond: harvest.pond, pondId: harvest.pondId })}
                    </TableCell>
                    <TableCell className="text-right">{harvest.totalWeight.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{harvest.fcr.toFixed(2)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => handleOpenBatchDialog(harvest)}>
                        <QrCode className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Lô hàng đã tạo</CardTitle>
                <CardDescription>Lô hàng có mã QR truy xuất</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={handleExportBatches}>
                <FileDown className="mr-2 h-4 w-4" />Xuất Excel
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {batches.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Chưa có lô hàng nào</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã lô</TableHead>
                    <TableHead>Khách hàng</TableHead>
                    <TableHead>Ngày giao</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batches.map((batch) => (
                    <TableRow key={batch.id}>
                      <TableCell className="font-mono text-sm">{batch.batchCode}</TableCell>
                      <TableCell>{batch.customerName}</TableCell>
                      <TableCell>{formatDate(batch.deliveryDate)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Batch creation dialog */}
      <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tạo lô hàng từ thu hoạch</DialogTitle>
            <DialogDescription>
              Thu hoạch ngày {selectedHarvest && formatDate(selectedHarvest.harvestDate)} -{' '}
              {selectedHarvest?.totalWeight.toLocaleString()} kg
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="customer">Khách hàng</Label>
              <Input
                id="customer"
                placeholder="Nhập tên khách hàng"
                value={draftCustomerName}
                onChange={(e) => setDraftCustomerName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Ngày giao</Label>
              <DatePicker date={draftDeliveryDate} setDate={setDraftDeliveryDate} fromDate={today} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="unitPrice">Giá bán (VNĐ/kg)</Label>
              <Input
                id="unitPrice"
                type="number"
                placeholder="120000"
                value={draftUnitPrice}
                onChange={(e) => setDraftUnitPrice(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchDialogOpen(false)}>Hủy</Button>
            <Button onClick={handleCreateBatch}>Tạo lô hàng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* QR dialog */}
      <Dialog open={qrDialogOpen} onOpenChange={setQrDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center">Mã QR Lô hàng</DialogTitle>
            <DialogDescription className="text-center">{newBatch?.batchCode}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center py-6">
            <div className="rounded-lg border-2 border-dashed p-8 bg-white">
              <div className="w-48 h-48 bg-muted flex items-center justify-center">
                <QrCode className="h-32 w-32 text-foreground" />
              </div>
            </div>
            <p className="mt-4 text-sm text-muted-foreground text-center">Scan để truy xuất nguồn gốc sản phẩm</p>
          </div>
          <DialogFooter className="flex gap-2 sm:gap-2">
            <Button variant="outline" className="flex-1">
              <Download className="mr-2 h-4 w-4" />Tải ảnh QR
            </Button>
            <Button className="flex-1">
              <Printer className="mr-2 h-4 w-4" />In phiếu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
