'use client'

import { FileDown, Plus, Loader2 } from 'lucide-react'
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
import { DatePicker } from '@/components/ui/date-picker'

export default function DiaryPage() {
  const {
    loading, error, saving,
    ponds, selectedPondId, setSelectedPondId, currentPond,
    feedingLogs, waterParams, treatments, waterChartData, feedTypes,

    feedingDialogOpen, setFeedingDialogOpen,
    draftFeedType, setDraftFeedType,
    draftAmount, setDraftAmount,
    draftSession, setDraftSession,
    draftFeedNotes, setDraftFeedNotes,
    draftFeedDate, setDraftFeedDate,
    handleSaveFeeding,

    waterDialogOpen, setWaterDialogOpen,
    draftPh, setDraftPh,
    draftDo, setDraftDo,
    draftTemp, setDraftTemp,
    draftSalinity, setDraftSalinity,
    draftWaterDate, setDraftWaterDate,
    handleSaveWater,

    diseaseDialogOpen, setDiseaseDialogOpen,
    draftDiseaseName, setDraftDiseaseName,
    draftMedicineName, setDraftMedicineName,
    draftDosage, setDraftDosage,
    draftStartDate, setDraftStartDate,
    draftEndDate, setDraftEndDate,
    draftDiseaseNotes, setDraftDiseaseNotes,
    handleSaveTreatment,

    mortalityDialogOpen, setMortalityDialogOpen,
    draftMortalityDate, setDraftMortalityDate,
    draftMortalityCount, setDraftMortalityCount,
    draftMortalityNotes, setDraftMortalityNotes,
    handleSaveMortality,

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

      {error && <p className="text-sm text-destructive">{error}</p>}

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
                        <DialogDescription>Ao: {currentPond?.name}</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label>Ngày *</Label>
                            <DatePicker date={draftFeedDate} setDate={setDraftFeedDate} />
                          </div>
                          <div className="grid gap-2">
                            <Label>Loại thức ăn *</Label>
                            <Select value={draftFeedType} onValueChange={setDraftFeedType}>
                              <SelectTrigger>
                                <SelectValue placeholder="Chọn thức ăn" />
                              </SelectTrigger>
                              <SelectContent>
                                {feedTypes.map((type) => (
                                  <SelectItem key={type.id} value={type.name}>
                                    {type.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label>Khối lượng (kg) *</Label>
                            <Input
                              type="number"
                              placeholder="0"
                              value={draftAmount}
                              onChange={(e) => setDraftAmount(e.target.value)}
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label>Ca</Label>
                            <Select value={draftSession} onValueChange={(v) => setDraftSession(v as any)}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="morning">Sáng</SelectItem>
                                <SelectItem value="afternoon">Chiều</SelectItem>
                                <SelectItem value="evening">Tối</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <Label>Ghi chú</Label>
                          <Textarea
                            placeholder="Ghi chú thêm"
                            value={draftFeedNotes}
                            onChange={(e) => setDraftFeedNotes(e.target.value)}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setFeedingDialogOpen(false)}>Hủy</Button>
                        <Button onClick={handleSaveFeeding} disabled={saving}>
                          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Lưu
                        </Button>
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
                  <CardTitle>Lịch sử nuôi</CardTitle>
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
                        <DialogDescription>Ao: {currentPond?.name}</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label>pH *</Label>
                            <Input type="number" step="0.1" placeholder="7.5" value={draftPh} onChange={(e) => setDraftPh(e.target.value)} />
                          </div>
                          <div className="grid gap-2">
                            <Label>DO (mg/L) *</Label>
                            <Input type="number" step="0.1" placeholder="5.0" value={draftDo} onChange={(e) => setDraftDo(e.target.value)} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label>Nhiệt độ (°C) *</Label>
                            <Input type="number" step="0.1" placeholder="28.5" value={draftTemp} onChange={(e) => setDraftTemp(e.target.value)} />
                          </div>
                          <div className="grid gap-2">
                            <Label>Độ mặn (‰)</Label>
                            <Input type="number" step="0.1" placeholder="15.0" value={draftSalinity} onChange={(e) => setDraftSalinity(e.target.value)} />
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <Label>Ngày đo *</Label>
                          <DatePicker date={draftWaterDate} setDate={setDraftWaterDate} />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setWaterDialogOpen(false)}>Hủy</Button>
                        <Button onClick={handleSaveWater} disabled={saving}>
                          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Lưu
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  Ngưỡng pH: {currentPond?.species?.phMin || '7.5'} - {currentPond?.species?.phMax || '8.5'}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Biểu đồ lịch sử thông số</CardTitle>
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
                <Dialog open={diseaseDialogOpen} onOpenChange={setDiseaseDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Thêm ghi chép điều trị</DialogTitle>
                      <DialogDescription>Ao: {currentPond?.name}</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label>Tên bệnh *</Label>
                        <Input placeholder="VD: Đốm trắng, EMS..." value={draftDiseaseName} onChange={(e) => setDraftDiseaseName(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label>Tên thuốc *</Label>
                          <Input placeholder="VD: Vitamin C" value={draftMedicineName} onChange={(e) => setDraftMedicineName(e.target.value)} />
                        </div>
                        <div className="grid gap-2">
                          <Label>Liều lượng</Label>
                          <Input placeholder="VD: 5g/kg thức ăn" value={draftDosage} onChange={(e) => setDraftDosage(e.target.value)} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label>Ngày bắt đầu *</Label>
                          <DatePicker date={draftStartDate} setDate={setDraftStartDate} />
                        </div>
                        <div className="grid gap-2">
                          <Label>Ngày kết thúc</Label>
                          <DatePicker date={draftEndDate} setDate={setDraftEndDate} />
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <Label>Ghi chú</Label>
                        <Textarea placeholder="Ghi chú thêm" value={draftDiseaseNotes} onChange={(e) => setDraftDiseaseNotes(e.target.value)} />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setDiseaseDialogOpen(false)}>Hủy</Button>
                      <Button onClick={handleSaveTreatment} disabled={saving}>
                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Lưu
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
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
                <Dialog open={mortalityDialogOpen} onOpenChange={setMortalityDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" />Thêm mới</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Ghi chép hao hụt</DialogTitle>
                      <DialogDescription>Ao: {currentPond?.name}</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label>Ngày *</Label>
                          <DatePicker date={draftMortalityDate} setDate={setDraftMortalityDate} />
                        </div>
                        <div className="grid gap-2">
                          <Label>Số lượng hao hụt (con) *</Label>
                          <Input type="number" placeholder="0" value={draftMortalityCount} onChange={(e) => setDraftMortalityCount(e.target.value)} />
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <Label>Ghi chú</Label>
                        <Textarea placeholder="Nguyên nhân hao hụt..." value={draftMortalityNotes} onChange={(e) => setDraftMortalityNotes(e.target.value)} />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setMortalityDialogOpen(false)}>Hủy</Button>
                      <Button onClick={handleSaveMortality} disabled={saving}>
                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Lưu
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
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
