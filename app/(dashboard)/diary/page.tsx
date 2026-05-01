'use client'

// ============================================
// VIEW: Diary Page (Thin Shell)
// 528 dòng → ~60 dòng
// ============================================

import { FileDown, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { useDiary } from '@/hooks/use-diary'
import { formatDate, getSessionLabel } from '@/lib/formatters'

export default function DiaryPage() {
  const {
    loading, ponds, selectedPondId, setSelectedPondId, currentPond,
    feedingLogs, treatments, waterChartData,
    feedingDialogOpen, setFeedingDialogOpen,
    waterDialogOpen, setWaterDialogOpen,
    handleExportFeeding, handleExportWater,
  } = useDiary()

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Nhật ký nuôi</h1>
          <p className="text-muted-foreground">Ghi chép và theo dõi các hoạt động nuôi trồng</p>
        </div>
        <Select value={selectedPondId} onValueChange={setSelectedPondId}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Chọn ao" />
          </SelectTrigger>
          <SelectContent>
            {ponds.map((pond) => (
              <SelectItem key={pond.id} value={pond.id}>{pond.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="feeding" className="space-y-4">
        <TabsList>
          <TabsTrigger value="feeding">Cho ăn</TabsTrigger>
          <TabsTrigger value="water">Môi trường nước</TabsTrigger>
          <TabsTrigger value="disease">Bệnh &amp; Thuốc</TabsTrigger>
          <TabsTrigger value="mortality">Hao hụt</TabsTrigger>
        </TabsList>

        {/* --- Feeding Tab --- */}
        <TabsContent value="feeding" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Nhập nhật ký cho ăn</CardTitle>
                    <CardDescription>Ghi chép lượng thức ăn hàng ngày</CardDescription>
                  </div>
                  <Dialog open={feedingDialogOpen} onOpenChange={setFeedingDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Thêm nhật ký cho ăn</DialogTitle>
                        <DialogDescription>Nhập thông tin cho ăn cho ao {currentPond?.name}</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                          <Label htmlFor="feedType">Loại thức ăn</Label>
                          <Input id="feedType" placeholder="Nhập loại thức ăn" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="amount">Khối lượng (kg)</Label>
                            <Input id="amount" type="number" placeholder="0" />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="session">Ca</Label>
                            <Select>
                              <SelectTrigger><SelectValue placeholder="Chọn ca" /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="morning">Sáng</SelectItem>
                                <SelectItem value="afternoon">Chiều</SelectItem>
                                <SelectItem value="evening">Tối</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="notes">Ghi chú</Label>
                          <Textarea id="notes" placeholder="Ghi chú thêm" />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setFeedingDialogOpen(false)}>Hủy</Button>
                        <Button onClick={() => setFeedingDialogOpen(false)}>Lưu</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">Chọn ao và nhập thông tin cho ăn vào form bên trên.</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Lịch sử 7 ngày</CardTitle>
                  <Button variant="outline" size="sm" onClick={handleExportFeeding}>
                    <FileDown className="mr-2 h-4 w-4" />Xuất Excel
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {feedingLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Chưa có dữ liệu</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ngày</TableHead>
                        <TableHead>Ca</TableHead>
                        <TableHead>Loại</TableHead>
                        <TableHead className="text-right">KL</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {feedingLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="text-sm">{formatDate(log.loggedAt)}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{getSessionLabel(log.session)}</Badge>
                          </TableCell>
                          <TableCell className="text-sm">{log.feedType}</TableCell>
                          <TableCell className="text-right text-sm">{log.amount}kg</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* --- Water Tab --- */}
        <TabsContent value="water" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Nhập thông số</CardTitle>
                    <CardDescription>Đo môi trường nước</CardDescription>
                  </div>
                  <Dialog open={waterDialogOpen} onOpenChange={setWaterDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Nhập thông số nước</DialogTitle>
                        <DialogDescription>Nhập thông số nước cho ao {currentPond?.name}</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="ph">pH</Label>
                            <Input id="ph" type="number" step="0.1" placeholder="7.5" />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="do">DO (mg/L)</Label>
                            <Input id="do" type="number" step="0.1" placeholder="5.0" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="temp">Nhiệt độ (°C)</Label>
                            <Input id="temp" type="number" step="0.1" placeholder="28.5" />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="salinity">Độ mặn (‰)</Label>
                            <Input id="salinity" type="number" step="0.1" placeholder="15.0" />
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setWaterDialogOpen(false)}>Hủy</Button>
                        <Button onClick={() => setWaterDialogOpen(false)}>Lưu</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  Ngưỡng cảnh báo pH: {currentPond?.species?.phMin || '7.5'} - {currentPond?.species?.phMax || '8.5'}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Biểu đồ thông số 7 ngày</CardTitle>
                  <Button variant="outline" size="sm" onClick={handleExportWater}>
                    <FileDown className="mr-2 h-4 w-4" />Xuất Excel
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={waterChartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="date" className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                      <ReferenceLine y={currentPond?.species?.phMin || 7.5} stroke="hsl(var(--destructive))" strokeDasharray="5 5" />
                      <ReferenceLine y={currentPond?.species?.phMax || 8.5} stroke="hsl(var(--destructive))" strokeDasharray="5 5" />
                      <Line type="monotone" dataKey="pH" stroke="hsl(var(--chart-1))" strokeWidth={2} />
                      <Line type="monotone" dataKey="DO" stroke="hsl(var(--chart-2))" strokeWidth={2} />
                      <Line type="monotone" dataKey="Nhiệt độ" stroke="hsl(var(--chart-4))" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* --- Disease Tab --- */}
        <TabsContent value="disease" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Bệnh &amp; Điều trị</CardTitle>
                  <CardDescription>Ghi chép tình trạng bệnh và các phương pháp điều trị</CardDescription>
                </div>
                <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
              </div>
            </CardHeader>
            <CardContent>
              {treatments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Chưa có ghi chép bệnh và điều trị</p>
              ) : (
                <div className="space-y-4">
                  {treatments.map((treatment) => (
                    <div key={treatment.id} className="relative pl-6 pb-4 border-l-2 border-muted last:pb-0">
                      <div className="absolute -left-2 top-0 h-4 w-4 rounded-full bg-warning" />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{treatment.diseaseName}</span>
                          <Badge variant="outline">
                            {formatDate(treatment.startDate)}
                            {treatment.endDate && ` - ${formatDate(treatment.endDate)}`}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">Thuốc: {treatment.medicineName} - {treatment.dosage}</p>
                        {treatment.notes && <p className="text-sm text-muted-foreground">{treatment.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- Mortality Tab --- */}
        <TabsContent value="mortality" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Hao hụt</CardTitle>
                  <CardDescription>Ghi chép số lượng hao hụt hàng ngày</CardDescription>
                </div>
                <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground text-center py-8">Chưa có ghi chép hao hụt</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
