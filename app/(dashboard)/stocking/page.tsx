'use client'

import { useEffect, useState } from 'react'
import { Plus, FileDown, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDate } from '@/lib/formatters'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PondRepository } from '@/repositories/pond.repository'
import { ApiService } from '@/services/api'
import { exportPondsToExcel } from '@/services/export'
import type { Pond, Species } from '@/models/types'
import { DatePicker } from '@/components/ui/date-picker'

const STATUS_LABEL: Record<string, string> = {
  active: 'Đang nuôi',
  warning: 'Cảnh báo',
  resting: 'Đang nghỉ',
  cleaning: 'Đang vệ sinh',
  error: 'Lỗi',
}

const STATUS_CLASS: Record<string, string> = {
  active: 'bg-green-100 text-green-800 hover:bg-green-100',
  warning: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
  resting: 'bg-slate-100 text-slate-700 hover:bg-slate-100',
  cleaning: 'bg-blue-100 text-blue-800 hover:bg-blue-100',
  error: 'bg-red-100 text-red-800 hover:bg-red-100',
}

export default function StockingPage() {
  const [ponds, setPonds] = useState<Pond[]>([])
  const [allPonds, setAllPonds] = useState<Pond[]>([]) // all ponds (including resting/cleaning) for stocking
  const [species, setSpecies] = useState<Species[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  // Draft state for stocking form
  const [draftPondId, setDraftPondId] = useState('')
  const [draftSpeciesId, setDraftSpeciesId] = useState('')
  const [draftStockingDate, setDraftStockingDate] = useState<Date | undefined>()
  const [draftQuantity, setDraftQuantity] = useState('')
  const [draftSupplier, setDraftSupplier] = useState('')

  useEffect(() => {
    async function loadData() {
      try {
        const [activePonds, allPondsData, speciesData] = await Promise.all([
          PondRepository.findActive(),
          ApiService.getPonds(),
          ApiService.getSpecies(),
        ])
        setPonds(activePonds)
        setAllPonds(allPondsData)
        setSpecies(speciesData)
      } catch (err) {
        console.error('Failed to load data:', err)
        setError('Không thể tải dữ liệu lô giống')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const handleCreateStocking = async () => {
    if (!draftPondId || !draftSpeciesId || !draftStockingDate || !draftQuantity) {
      setError('Vui lòng nhập đầy đủ Ao, Loại giống, Ngày thả và Số lượng')
      return
    }
    try {
      setSaving(true)
      setError(null)

      // Update the pond's stocking info + reset culture_start_date + change status to active
      const { supabase } = await import('@/lib/supabase')
      const { error: updateError } = await supabase
        .from('ponds')
        .update({
          species_id: draftSpeciesId,
          stocking_date: draftStockingDate,
          culture_start_date: draftStockingDate.toISOString().slice(0, 10),
          stocking_quantity: Number(draftQuantity),
          status: 'active',
        })
        .eq('id', draftPondId)
        .is('deleted_at', null)

      if (updateError) throw updateError

      // Refresh list
      const [updatedActive, updatedAll] = await Promise.all([
        PondRepository.findActive(),
        ApiService.getPonds(),
      ])
      setPonds(updatedActive)
      setAllPonds(updatedAll)

      setDialogOpen(false)
      setDraftPondId('')
      setDraftSpeciesId('')
      setDraftStockingDate(undefined)
      setDraftQuantity('')
      setDraftSupplier('')
    } catch (err) {
      console.error('Failed to create stocking:', err)
      setError('Không thể tạo lô giống. Kiểm tra lại dữ liệu.')
    } finally {
      setSaving(false)
    }
  }

  // Ponds available for new stocking (not currently active)
  const availableForStocking = allPonds.filter(
    (p) => p.status === 'resting' || p.status === 'cleaning'
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lô giống</h1>
          <p className="text-muted-foreground">
            Quản lý thông tin thả giống các ao nuôi
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => exportPondsToExcel(ponds)}>
            <FileDown className="mr-2 h-4 w-4" />
            Xuất Excel
          </Button>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Tạo lô giống
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Tạo lô giống mới</DialogTitle>
                <DialogDescription>
                  Thả giống mới vào ao đang trống (Nghỉ / Vệ sinh)
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Chọn ao *</Label>
                  <Select value={draftPondId} onValueChange={setDraftPondId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn ao cần thả giống" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableForStocking.length === 0 ? (
                        <SelectItem value="none" disabled>
                          Không có ao trống (cần ao Nghỉ hoặc Vệ sinh)
                        </SelectItem>
                      ) : (
                        availableForStocking.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} — {STATUS_LABEL[p.status]}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {availableForStocking.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Chỉ có thể thả giống vào ao đang ở trạng thái "Đang nghỉ" hoặc "Đang vệ sinh".
                    </p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label>Loại giống *</Label>
                  <Select value={draftSpeciesId} onValueChange={setDraftSpeciesId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn loại giống" />
                    </SelectTrigger>
                    <SelectContent>
                      {species.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Ngày thả *</Label>
                    <DatePicker date={draftStockingDate} setDate={setDraftStockingDate} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="stocking-qty">Số lượng (con) *</Label>
                    <Input
                      id="stocking-qty"
                      type="number"
                      placeholder="VD: 100000"
                      value={draftQuantity}
                      onChange={(e) => setDraftQuantity(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="supplier">Nhà cung cấp giống</Label>
                  <Input
                    id="supplier"
                    placeholder="VD: Công ty Giống CP Việt Nam"
                    value={draftSupplier}
                    onChange={(e) => setDraftSupplier(e.target.value)}
                  />
                </div>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
                <Button
                  onClick={handleCreateStocking}
                  disabled={saving || availableForStocking.length === 0}
                >
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {saving ? 'Đang lưu...' : 'Thả giống'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách lô giống đang nuôi</CardTitle>
          <CardDescription>
            {loading ? 'Đang tải...' : `${ponds.length} ao đang trong giai đoạn nuôi`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Đang tải dữ liệu...</span>
            </div>
          )}
          {!loading && !error && ponds.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Không có ao nào đang nuôi.
            </p>
          )}
          {!loading && !error && ponds.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ao</TableHead>
                  <TableHead>Loại giống</TableHead>
                  <TableHead className="text-right">Số lượng thả (con)</TableHead>
                  <TableHead>Ngày thả</TableHead>
                  <TableHead className="text-right">Diện tích (m²)</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ponds.map((pond) => (
                  <TableRow key={pond.id}>
                    <TableCell className="font-medium">
                      {pond.name || pond.code}
                    </TableCell>
                    <TableCell>
                      {pond.species?.name ?? <span className="text-muted-foreground italic">Chưa xác định</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      {pond.stockingQuantity
                        ? pond.stockingQuantity.toLocaleString('vi-VN')
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      {pond.stockingDate
                        ? formatDate(pond.stockingDate)
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      {pond.area ? pond.area.toLocaleString('vi-VN') : '—'}
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_CLASS[pond.status] ?? ''}>
                        {STATUS_LABEL[pond.status] ?? pond.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
