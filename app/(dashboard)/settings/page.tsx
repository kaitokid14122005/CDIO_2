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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
    speciesDialogOpen, setSpeciesDialogOpen,
    feedDialogOpen, setFeedDialogOpen,
    medicineDialogOpen, setMedicineDialogOpen,
    supplierDialogOpen, setSupplierDialogOpen,

    draftSpeciesName, setDraftSpeciesName,
    draftSpeciesPhMin, setDraftSpeciesPhMin,
    draftSpeciesPhMax, setDraftSpeciesPhMax,
    draftSpeciesDoMin, setDraftSpeciesDoMin,
    draftSpeciesTempMin, setDraftSpeciesTempMin,
    draftSpeciesTempMax, setDraftSpeciesTempMax,

    draftFeedName, setDraftFeedName,
    draftFeedBrand, setDraftFeedBrand,
    draftFeedProtein, setDraftFeedProtein,
    draftFeedPrice, setDraftFeedPrice,

    draftMedName, setDraftMedName,
    draftMedType, setDraftMedType,
    draftMedUsage, setDraftMedUsage,
    draftMedWithdrawal, setDraftMedWithdrawal,
    draftMedPrice, setDraftMedPrice,

    draftSupName, setDraftSupName,
    draftSupType, setDraftSupType,
    draftSupPhone, setDraftSupPhone,
    draftSupAddress, setDraftSupAddress,

    draftFarmName, setDraftFarmName,
    draftFarmAddress, setDraftFarmAddress,
    draftFarmPhone, setDraftFarmPhone,
    draftFarmManager, setDraftFarmManager,

    handleCreateSpecies,
    handleCreateFeed,
    handleCreateMedicine,
    handleCreateSupplier,
    handleUpdateFarm,
    handleExportSpecies,

    editingId, setEditingId,
    handleEditSpecies, handleEditFeed, handleEditMedicine, handleEditSupplier,
    handleDeleteSpecies, handleDeleteFeed, handleDeleteMedicine, handleDeleteSupplier,
    resetSpeciesDraft,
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
          <TabsTrigger value="medicine">Thuốc & hóa chất</TabsTrigger>
          <TabsTrigger value="supplier">Nhà cung cấp</TabsTrigger>
          <TabsTrigger value="thresholds">Ngưỡng cảnh báo</TabsTrigger>
          <TabsTrigger value="farm">Thông tin trang trại</TabsTrigger>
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
                        <DialogTitle>{editingId ? 'Cập nhật loài nuôi' : 'Thêm loài nuôi mới'}</DialogTitle>
                        <DialogDescription>Nhập thông tin loài nuôi và ngưỡng cảnh báo</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                          <Label htmlFor="name">Tên loài</Label>
                          <Input id="name" placeholder="Nhập tên loài" value={draftSpeciesName} onChange={(e) => setDraftSpeciesName(e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label>pH Min</Label>
                            <Input type="number" step="0.1" placeholder="7.0" value={draftSpeciesPhMin} onChange={(e) => setDraftSpeciesPhMin(e.target.value)} />
                          </div>
                          <div className="grid gap-2">
                            <Label>pH Max</Label>
                            <Input type="number" step="0.1" placeholder="8.5" value={draftSpeciesPhMax} onChange={(e) => setDraftSpeciesPhMax(e.target.value)} />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="grid gap-2">
                            <Label>DO Min</Label>
                            <Input type="number" step="0.1" placeholder="4.0" value={draftSpeciesDoMin} onChange={(e) => setDraftSpeciesDoMin(e.target.value)} />
                          </div>
                          <div className="grid gap-2">
                            <Label>Nhiệt độ Min</Label>
                            <Input type="number" placeholder="26" value={draftSpeciesTempMin} onChange={(e) => setDraftSpeciesTempMin(e.target.value)} />
                          </div>
                          <div className="grid gap-2">
                            <Label>Nhiệt độ Max</Label>
                            <Input type="number" placeholder="32" value={draftSpeciesTempMax} onChange={(e) => setDraftSpeciesTempMax(e.target.value)} />
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => { setSpeciesDialogOpen(false); setEditingId(null); resetSpeciesDraft(); }}>Hủy</Button>
                        <Button onClick={handleCreateSpecies}>{editingId ? 'Cập nhật' : 'Lưu'}</Button>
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
                        <TableCell className="text-center">{s.phMin} - {s.phMax}</TableCell>
                      <TableCell className="text-center">{s.doMin}</TableCell>
                      <TableCell className="text-center">{s.tempMin} - {s.tempMax}°C</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditSpecies(s)}>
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
                                <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => handleDeleteSpecies(s.id)}>Xóa</AlertDialogAction>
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
                <Dialog open={feedDialogOpen} onOpenChange={setFeedDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingId ? 'Cập nhật thức ăn' : 'Thêm thức ăn mới'}</DialogTitle>
                      <DialogDescription>Nhập thông tin thức ăn</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="feedName">Tên thức ăn</Label>
                        <Input id="feedName" placeholder="Nhập tên" value={draftFeedName} onChange={(e) => setDraftFeedName(e.target.value)} />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="feedBrand">Nhãn hiệu</Label>
                        <Input id="feedBrand" placeholder="Nhập nhãn hiệu" value={draftFeedBrand} onChange={(e) => setDraftFeedBrand(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label>Protein (%)</Label>
                          <Input type="number" placeholder="40" value={draftFeedProtein} onChange={(e) => setDraftFeedProtein(e.target.value)} />
                        </div>
                        <div className="grid gap-2">
                          <Label>Giá (VND/kg)</Label>
                          <Input type="number" placeholder="25000" value={draftFeedPrice} onChange={(e) => setDraftFeedPrice(e.target.value)} />
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => { setFeedDialogOpen(false); setEditingId(null); }}>Hủy</Button>
                      <Button onClick={handleCreateFeed}>{editingId ? 'Cập nhật' : 'Lưu'}</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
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
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditFeed(feed)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteFeed(feed.id)}><Trash2 className="h-4 w-4" /></Button>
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
                <Dialog open={medicineDialogOpen} onOpenChange={setMedicineDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingId ? 'Cập nhật thuốc' : 'Thêm thuốc & hóa chất mới'}</DialogTitle>
                      <DialogDescription>Nhập thông tin sử dụng</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="medName">Tên thuốc/hóa chất</Label>
                        <Input id="medName" placeholder="Nhập tên" value={draftMedName} onChange={(e) => setDraftMedName(e.target.value)} />
                      </div>
                      <div className="grid gap-2">
                        <Label>Phân loại</Label>
                        <Select value={draftMedType} onValueChange={setDraftMedType}>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn loại" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="antibiotic">Kháng sinh</SelectItem>
                            <SelectItem value="vitamin">Vitamin</SelectItem>
                            <SelectItem value="probiotic">Men vi sinh</SelectItem>
                            <SelectItem value="chemical">Hóa chất</SelectItem>
                            <SelectItem value="other">Khác</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="medUsage">Công dụng</Label>
                        <Input id="medUsage" placeholder="Nhập công dụng" value={draftMedUsage} onChange={(e) => setDraftMedUsage(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="medWithdrawal">Thời gian cách ly (ngày)</Label>
                          <Input id="medWithdrawal" type="number" placeholder="0" value={draftMedWithdrawal} onChange={(e) => setDraftMedWithdrawal(e.target.value)} />
                        </div>
                        <div className="grid gap-2">
                          <Label>Giá (VND/đơn vị)</Label>
                          <Input type="number" placeholder="50000" value={draftMedPrice} onChange={(e) => setDraftMedPrice(e.target.value)} />
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => { setMedicineDialogOpen(false); setEditingId(null); }}>Hủy</Button>
                      <Button onClick={handleCreateMedicine}>{editingId ? 'Cập nhật' : 'Lưu'}</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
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
                    <TableHead className="text-right">Giá (VND)</TableHead>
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
                      <TableCell className="text-right">{med.price?.toLocaleString() || '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditMedicine(med)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteMedicine(med.id)}><Trash2 className="h-4 w-4" /></Button>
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
                <Dialog open={supplierDialogOpen} onOpenChange={setSupplierDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingId ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp mới'}</DialogTitle>
                      <DialogDescription>Nhập thông tin liên hệ</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="supName">Tên nhà cung cấp</Label>
                        <Input id="supName" placeholder="Nhập tên" value={draftSupName} onChange={(e) => setDraftSupName(e.target.value)} />
                      </div>
                      <div className="grid gap-2">
                        <Label>Loại cung cấp</Label>
                        <Select value={draftSupType} onValueChange={setDraftSupType}>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn loại" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="seed">Giống</SelectItem>
                            <SelectItem value="feed">Thức ăn</SelectItem>
                            <SelectItem value="medicine">Thuốc</SelectItem>
                            <SelectItem value="equipment">Thiết bị</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="supPhone">Số điện thoại</Label>
                        <Input id="supPhone" placeholder="Nhập số điện thoại" value={draftSupPhone} onChange={(e) => setDraftSupPhone(e.target.value)} />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="supAddress">Địa chỉ</Label>
                        <Input id="supAddress" placeholder="Nhập địa chỉ" value={draftSupAddress} onChange={(e) => setDraftSupAddress(e.target.value)} />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => { setSupplierDialogOpen(false); setEditingId(null); }}>Hủy</Button>
                      <Button onClick={handleCreateSupplier}>{editingId ? 'Cập nhật' : 'Lưu'}</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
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
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditSupplier(sup)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteSupplier(sup.id)}><Trash2 className="h-4 w-4" /></Button>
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
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditSpecies(s)}><Pencil className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Farm Info */}
        <TabsContent value="farm">
          <Card>
            <CardHeader>
              <CardTitle>Thông tin nguồn gốc trang trại</CardTitle>
              <CardDescription>Thông tin này sẽ hiển thị trên tem truy xuất nguồn gốc</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="farmName">Tên trang trại</Label>
                  <Input id="farmName" placeholder="Ví dụ: Trang trại Minh Phát" value={draftFarmName} onChange={(e) => setDraftFarmName(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="farmManager">Chủ trang trại / Quản lý</Label>
                  <Input id="farmManager" placeholder="Nhập tên người quản lý" value={draftFarmManager} onChange={(e) => setDraftFarmManager(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="farmPhone">Số điện thoại</Label>
                  <Input id="farmPhone" placeholder="Nhập số điện thoại" value={draftFarmPhone} onChange={(e) => setDraftFarmPhone(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="farmAddress">Địa chỉ</Label>
                  <Input id="farmAddress" placeholder="Nhập địa chỉ chi tiết" value={draftFarmAddress} onChange={(e) => setDraftFarmAddress(e.target.value)} />
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={handleUpdateFarm}>
                  Lưu thay đổi
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
