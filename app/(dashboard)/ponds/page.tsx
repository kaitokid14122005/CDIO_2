'use client'

// ============================================
// VIEW: Ponds Page with Create Dialog
// ============================================

import { Search, FileDown, Plus, Loader2, SlidersHorizontal, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useState as useLocalState } from 'react'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { DatePicker } from '@/components/ui/date-picker'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { PondCard } from '@/components/ponds/pond-card'
import { usePonds, STATUS_OPTIONS } from '@/hooks/use-ponds'
import type { Pond } from '@/models/types'

export default function PondsPage() {
  const [pondToDelete, setPondToDelete] = useLocalState<Pond | null>(null)
  const {
    loading, filteredPonds, species,
    statusFilter, setStatusFilter,
    searchQuery, setSearchQuery,
    handleExport,
    dialogOpen, setDialogOpen,
    draftCode, setDraftCode,
    draftName, setDraftName,
    draftArea, setDraftArea,
    draftSpeciesId, setDraftSpeciesId,
    draftCustomSpecies, setDraftCustomSpecies,
    draftStatus, setDraftStatus,
    draftStockingDate, setDraftStockingDate,
    draftCultureDate, setDraftCultureDate,
    draftStockingQty, setDraftStockingQty,
    draftIotDeviceId, setDraftIotDeviceId,
    saving, error,
    handleCreatePond,
    deletingPondId,
    handleDeletePond,
    configDialogOpen, setConfigDialogOpen,
    configPond,
    cfgPhMin, setCfgPhMin,
    cfgPhMax, setCfgPhMax,
    cfgDoMin, setCfgDoMin,
    cfgDoMax, setCfgDoMax,
    cfgTempMin, setCfgTempMin,
    cfgTempMax, setCfgTempMax,
    cfgSalinityMin, setCfgSalinityMin,
    cfgSalinityMax, setCfgSalinityMax,
    savingConfig,
    handleOpenConfig,
    handleSaveConfig,
  } = usePonds()

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex gap-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Danh sách ao</h1>
          <p className="text-muted-foreground">Quản lý tất cả các ao nuôi trong trại</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Thêm ao mới
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Thêm ao nuôi mới</DialogTitle>
              <DialogDescription>Nhập thông tin ao nuôi mới vào hệ thống</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="pond-code">Mã ao *</Label>
                  <Input
                    id="pond-code"
                    placeholder="VD: A05"
                    value={draftCode}
                    onChange={(e) => setDraftCode(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pond-name">Tên ao *</Label>
                  <Input
                    id="pond-name"
                    placeholder="VD: Ao A05"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="pond-area">Diện tích (m²) *</Label>
                  <Input
                    id="pond-area"
                    type="number"
                    placeholder="VD: 5000"
                    value={draftArea}
                    onChange={(e) => setDraftArea(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Trạng thái</Label>
                  <Select value={draftStatus} onValueChange={setDraftStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Đang nuôi</SelectItem>
                      <SelectItem value="resting">Đang nghỉ</SelectItem>
                      <SelectItem value="cleaning">Đang vệ sinh</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label>Loại giống *</Label>
                <Select value={draftSpeciesId} onValueChange={(val) => {
                  if (val === '__custom__') {
                    setDraftSpeciesId('__custom__')
                  } else {
                    setDraftSpeciesId(val)
                  }
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn loại giống" />
                  </SelectTrigger>
                  <SelectContent>
                    {species.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                    <SelectItem value="__custom__">➕ Thêm loại mới...</SelectItem>
                  </SelectContent>
                </Select>
                {draftSpeciesId === '__custom__' && (
                  <Input
                    placeholder="Nhập tên loại giống (VD: Cá bống tượng)"
                    value={draftCustomSpecies}
                    onChange={(e) => setDraftCustomSpecies(e.target.value)}
                    autoFocus
                  />
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="iot-device-id">Mã thiết bị IoT (tùy chọn)</Label>
                <Input
                  id="iot-device-id"
                  placeholder="VD: ESP32-A09"
                  value={draftIotDeviceId}
                  onChange={(e) => setDraftIotDeviceId(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Dữ liệu cảm biến sẽ tự động gắn vào ao nếu trùng mã thiết bị.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Ngày thả giống</Label>
                  <DatePicker 
                    date={draftStockingDate} 
                    setDate={(date) => {
                      setDraftStockingDate(date)
                      if (date) setDraftCultureDate(date)
                    }} 
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Ngày bắt đầu nuôi</Label>
                  <DatePicker date={draftCultureDate} setDate={setDraftCultureDate} />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="stocking-qty">Số lượng thả (con)</Label>
                  <Input
                    id="stocking-qty"
                    type="number"
                    placeholder="VD: 100000"
                    value={draftStockingQty}
                    onChange={(e) => setDraftStockingQty(e.target.value)}
                  />
                </div>
              </div>

              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
              <Button onClick={handleCreatePond} disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {saving ? 'Đang lưu...' : 'Thêm ao'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Tìm theo mã ao..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={handleExport}>
          <FileDown className="mr-2 h-4 w-4" />
          Xuất Excel
        </Button>
      </div>

      {filteredPonds.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Không tìm thấy ao nào</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPonds.map((pond) => (
            <div key={pond.id} className="relative group">
              <PondCard pond={pond} />
              <button
                onClick={() => handleOpenConfig(pond)}
                title="Cấu hình ngưỡng IoT"
                className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-background/80 border border-border opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
              <button
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  setPondToDelete(pond)
                }}
                title="Xóa ao"
                className="absolute top-3 right-12 z-10 p-1.5 rounded-full bg-background/80 border border-border opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* IoT Threshold Config Dialog */}
      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Cấu hình ngưỡng cảnh báo IoT
            </DialogTitle>
            <DialogDescription>
              Ao: <span className="font-semibold text-foreground">{configPond?.name}</span> — Đặt ngưỡng riêng cho ao này. Để trống để dùng ngưỡng mặc định của loài giống.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">pH tối thiểu</Label>
                <Input type="number" step="0.1" placeholder="VD: 7.5" value={cfgPhMin} onChange={(e) => setCfgPhMin(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">pH tối đa</Label>
                <Input type="number" step="0.1" placeholder="VD: 8.5" value={cfgPhMax} onChange={(e) => setCfgPhMax(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">DO tối thiểu (mg/L)</Label>
                <Input type="number" step="0.1" placeholder="VD: 4.0" value={cfgDoMin} onChange={(e) => setCfgDoMin(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">DO tối đa (mg/L)</Label>
                <Input type="number" step="0.1" placeholder="VD: 20.0" value={cfgDoMax} onChange={(e) => setCfgDoMax(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">Nhiệt độ tối thiểu (°C)</Label>
                <Input type="number" step="0.5" placeholder="VD: 25.0" value={cfgTempMin} onChange={(e) => setCfgTempMin(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">Nhiệt độ tối đa (°C)</Label>
                <Input type="number" step="0.5" placeholder="VD: 32.0" value={cfgTempMax} onChange={(e) => setCfgTempMax(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">Độ mặn tối thiểu (ppt)</Label>
                <Input type="number" step="0.5" placeholder="VD: 5.0" value={cfgSalinityMin} onChange={(e) => setCfgSalinityMin(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">Độ mặn tối đa (ppt)</Label>
                <Input type="number" step="0.5" placeholder="VD: 25.0" value={cfgSalinityMax} onChange={(e) => setCfgSalinityMax(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfigDialogOpen(false)}>Hủy</Button>
            <Button onClick={handleSaveConfig} disabled={savingConfig}>
              {savingConfig && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {savingConfig ? 'Đang lưu...' : 'Lưu cấu hình'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={pondToDelete !== null} onOpenChange={(open) => !open && setPondToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa ao nuôi?</AlertDialogTitle>
            <AlertDialogDescription>
              Ao <span className="font-semibold text-foreground">{pondToDelete?.name}</span> sẽ bị xóa khỏi hệ thống. Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingPondId !== null}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deletingPondId !== null}
              onClick={async (event) => {
                event.preventDefault()
                if (!pondToDelete) return
                const deleted = await handleDeletePond(pondToDelete)
                if (deleted) setPondToDelete(null)
              }}
            >
              {deletingPondId !== null && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Xóa ao
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
