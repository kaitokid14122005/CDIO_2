'use client'

// ============================================
// VIEW: Settings Page (Thin Shell)
// ============================================

import { Plus, Pencil, Trash2, FileDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { useSettings } from '@/hooks/use-settings'

const MEDICINE_TYPE_LABELS: Record<string, string> = {
  antibiotic: 'Kháng sinh', vitamin: 'Vitamin',
  probiotic: 'Men vi sinh', chemical: 'Hóa chất', other: 'Khác',
}
const SUPPLIER_TYPE_LABELS: Record<string, string> = {
  seed: 'Giống', feed: 'Thức ăn', medicine: 'Thuốc', equipment: 'Thiết bị',
}

export default function SettingsPage() {
  const {
    loading, species, feedTypes, medicines, suppliers,
    speciesDialogOpen, setSpeciesDialogOpen, handleExportSpecies,
  } = useSettings()

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-96" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Cài đặt</h1>
        <p className="text-muted-foreground">Quản lý danh mục và cấu hình hệ thống</p>
      </div>

      <Tabs defaultValue="species" className="space-y-4">
        <TabsList>
          <TabsTrigger value="species">Loài nuôi</TabsTrigger>
          <TabsTrigger value="feed">Thức ăn</TabsTrigger>
          <TabsTrigger value="medicine">Thuốc &amp; Hóa chất</TabsTrigger>
          <TabsTrigger value="supplier">Nhà cung cấp</TabsTrigger>
          <TabsTrigger value="threshold">Ngưỡng cảnh báo</TabsTrigger>
        </TabsList>

        {/* Species */}
        <TabsContent value="species">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Danh mục loài nuôi</CardTitle>
                  <CardDescription>Quản lý các loài thủy sản đang nuôi trồng</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleExportSpecies}>
                    <FileDown className="mr-2 h-4 w-4" />Xuất Excel
                  </Button>
                  <Dialog open={speciesDialogOpen} onOpenChange={setSpeciesDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Thêm loài nuôi mới</DialogTitle>
                        <DialogDescription>Nhập thông tin loài nuôi và ngưỡng cảnh báo</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                          <Label htmlFor="name">Tên loài</Label>
                          <Input id="name" placeholder="Nhập tên loài" />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="scientific">Tên khoa học</Label>
                          <Input id="scientific" placeholder="Tên Latin" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label>pH Min</Label>
                            <Input type="number" step="0.1" placeholder="7.0" />
                          </div>
                          <div className="grid gap-2">
                            <Label>pH Max</Label>
                            <Input type="number" step="0.1" placeholder="8.5" />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="grid gap-2">
                            <Label>DO Min</Label>
                            <Input type="number" step="0.1" placeholder="4.0" />
                          </div>
                          <div className="grid gap-2">
                            <Label>Nhiệt độ Min</Label>
                            <Input type="number" placeholder="26" />
                          </div>
                          <div className="grid gap-2">
                            <Label>Nhiệt độ Max</Label>
                            <Input type="number" placeholder="32" />
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setSpeciesDialogOpen(false)}>Hủy</Button>
                        <Button onClick={() => setSpeciesDialogOpen(false)}>Lưu</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên loài</TableHead>
                    <TableHead>Tên khoa học</TableHead>
                    <TableHead className="text-center">pH</TableHead>
                    <TableHead className="text-center">DO Min</TableHead>
                    <TableHead className="text-center">Nhiệt độ</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {species.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="italic text-muted-foreground">{s.scientificName}</TableCell>
                      <TableCell className="text-center">{s.phMin} - {s.phMax}</TableCell>
                      <TableCell className="text-center">{s.doMin}</TableCell>
                      <TableCell className="text-center">{s.tempMin} - {s.tempMax}°C</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Xác nhận xóa?</AlertDialogTitle>
                                <AlertDialogDescription>Hành động này không thể hoàn tác.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Hủy</AlertDialogCancel>
                                <AlertDialogAction className="bg-destructive text-destructive-foreground">Xóa</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Feed */}
        <TabsContent value="feed">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Danh mục thức ăn</CardTitle>
                  <CardDescription>Quản lý các loại thức ăn</CardDescription>
                </div>
                <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên</TableHead>
                    <TableHead>Nhãn hiệu</TableHead>
                    <TableHead className="text-center">Protein (%)</TableHead>
                    <TableHead className="text-right">Giá (VND/kg)</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {feedTypes.map((feed) => (
                    <TableRow key={feed.id}>
                      <TableCell className="font-medium">{feed.name}</TableCell>
                      <TableCell>{feed.brand || '-'}</TableCell>
                      <TableCell className="text-center">{feed.protein || '-'}</TableCell>
                      <TableCell className="text-right">{feed.price?.toLocaleString() || '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Medicine */}
        <TabsContent value="medicine">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Danh mục thuốc &amp; hóa chất</CardTitle>
                  <CardDescription>Quản lý thuốc và hóa chất sử dụng</CardDescription>
                </div>
                <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên</TableHead>
                    <TableHead>Loại</TableHead>
                    <TableHead>Công dụng</TableHead>
                    <TableHead className="text-center">Thời gian cách ly</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {medicines.map((med) => (
                    <TableRow key={med.id}>
                      <TableCell className="font-medium">{med.name}</TableCell>
                      <TableCell>
                        <Badge variant={med.type === 'antibiotic' ? 'default' : 'secondary'}>
                          {MEDICINE_TYPE_LABELS[med.type] || med.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{med.usage || '-'}</TableCell>
                      <TableCell className="text-center">{med.withdrawalPeriod ? `${med.withdrawalPeriod} ngày` : '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Supplier */}
        <TabsContent value="supplier">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Nhà cung cấp</CardTitle>
                  <CardDescription>Quản lý thông tin nhà cung cấp</CardDescription>
                </div>
                <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên</TableHead>
                    <TableHead>Loại</TableHead>
                    <TableHead>Số điện thoại</TableHead>
                    <TableHead>Địa chỉ</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suppliers.map((sup) => (
                    <TableRow key={sup.id}>
                      <TableCell className="font-medium">{sup.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{SUPPLIER_TYPE_LABELS[sup.type] || sup.type}</Badge>
                      </TableCell>
                      <TableCell>{sup.phone || '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{sup.address || '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Threshold */}
        <TabsContent value="threshold">
          <Card>
            <CardHeader>
              <CardTitle>Ngưỡng cảnh báo</CardTitle>
              <CardDescription>Cấu hình ngưỡng cảnh báo thông số môi trường theo loài nuôi</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Loài nuôi</TableHead>
                    <TableHead className="text-center">pH Min</TableHead>
                    <TableHead className="text-center">pH Max</TableHead>
                    <TableHead className="text-center">DO Min (mg/L)</TableHead>
                    <TableHead className="text-center">Nhiệt độ Min (°C)</TableHead>
                    <TableHead className="text-center">Nhiệt độ Max (°C)</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {species.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="text-center">{s.phMin}</TableCell>
                      <TableCell className="text-center">{s.phMax}</TableCell>
                      <TableCell className="text-center">{s.doMin}</TableCell>
                      <TableCell className="text-center">{s.tempMin}</TableCell>
                      <TableCell className="text-center">{s.tempMax}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
