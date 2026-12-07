'use client'

// ============================================
// VIEW: Traceability Page (Seller Control Center + Buyer Preview)
// ============================================

import {
  Search,
  QrCode,
  Download,
  Printer,
  Copy,
  ExternalLink,
  Plus,
  Route,
  Award,
  Lock,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useTraceability } from '@/hooks/use-traceability'
import { BatchQrCode } from '@/components/trace/batch-qr-code'
import { BatchResult } from '@/components/trace/batch-result'
import { QrScanner } from '@/components/trace/qr-scanner'
import {
  copyBatchTraceLink,
  downloadQrElementAsPng,
  printBatchQrLabel,
} from '@/utils/qr-export'

const TIMELINE_STAGES = [
  'Thu hoạch',
  'Kiểm nghiệm',
  'Đóng gói',
  'Vận chuyển',
  'Giao hàng',
]

const CERT_PRESETS = [
  'Phiếu test dư lượng kháng sinh (Âm tính)',
  'Chứng nhận VietGAP',
  'Chứng nhận ASC',
  'Chứng nhận GlobalG.A.P',
  'Giấy kiểm dịch xuất trại',
]

export default function TraceabilityPage() {
  const {
    searchQuery,
    setSearchQuery,
    loading,
    submitting,
    traceData,
    notFound,
    recentBatches,
    handleSearch,
    handleKeyDown,
    handleUpdateStatus,
    handleAddTimeline,
    handleAddCertificate,
    handleDeleteCertificate,
  } = useTraceability()

  const [scannerOpen, setScannerOpen] = useState(false)
  const qrContainerRef = useRef<HTMLDivElement>(null)

  // Form state: Thêm mốc hành trình bàn giao
  const [stage, setStage] = useState('Đóng gói')
  const [location, setLocation] = useState('')
  const [timelineNote, setTimelineNote] = useState('')

  // Form state: Đính kèm chứng nhận / phiếu kiểm nghiệm
  const [certType, setCertType] = useState(CERT_PRESETS[0])
  const [issuedBy, setIssuedBy] = useState('')
  const [issuedDate, setIssuedDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [fileUrl, setFileUrl] = useState('')

  const onCopyLink = async () => {
    if (!traceData) return
    const url = await copyBatchTraceLink(traceData.batch_code)
    toast.success(`Đã sao chép link truy xuất: ${url}`)
  }

  const onDownloadQr = async () => {
    if (!traceData) return
    const ok = await downloadQrElementAsPng(qrContainerRef.current, traceData.batch_code)
    if (ok) toast.success('Đã tải ảnh QR PNG')
    else toast.error('Không thể xuất ảnh QR')
  }

  const onPrintTicket = () => {
    if (!traceData) return
    const ok = printBatchQrLabel(qrContainerRef.current, {
      batchCode: traceData.batch_code,
      species: traceData.species,
      weightKg: traceData.weight_kg,
      averageSize: traceData.average_size,
      harvestDate: traceData.harvest_date,
      pondLabel: traceData.ponds
        ? `${traceData.ponds.name || ''} ${
            traceData.ponds.code ? `(${traceData.ponds.code})` : ''
          }`.trim()
        : undefined,
      farmName: traceData.farms?.name,
      farmPhone: traceData.farms?.phone,
    })
    if (!ok) toast.error('Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép pop-up.')
  }

  const onSubmitTimeline = async (e: React.FormEvent) => {
    e.preventDefault()
    const ok = await handleAddTimeline({
      stage,
      location,
      note: timelineNote,
    })
    if (ok) {
      setLocation('')
      setTimelineNote('')
    }
  }

  const onSubmitCert = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!certType.trim()) {
      toast.error('Vui lòng nhập tên chứng nhận hoặc phiếu kiểm nghiệm')
      return
    }
    const ok = await handleAddCertificate({
      certType,
      issuedBy,
      issuedDate,
      fileUrl,
    })
    if (ok) {
      setIssuedBy('')
      setFileUrl('')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Truy xuất nguồn gốc</h1>
        <p className="text-muted-foreground">
          Quản lý hồ sơ lô hàng, in tem QR dán thùng và cập nhật mốc bàn giao cho thương lái / nhà máy
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tìm kiếm &amp; Chọn nhanh lô hàng</CardTitle>
          <CardDescription>
            Nhập mã lô, quét QR hoặc chọn trực tiếp từ các lô vừa xuất tại trại
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Nhập mã lô hàng (VD: TS-202605-YX5N)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="pl-9"
              />
            </div>
            <Button onClick={() => handleSearch()} disabled={loading}>
              {loading ? 'Đang tìm...' : 'Tìm kiếm'}
            </Button>
            <Button
              variant="outline"
              type="button"
              onClick={() => setScannerOpen((v) => !v)}
            >
              <QrCode className="mr-2 h-4 w-4" />
              Quét QR
            </Button>
          </div>

          {recentBatches.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-muted-foreground">Lô gần đây:</span>
              {recentBatches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSearch(b.batchCode)}
                  className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
                    traceData?.batch_code === b.batchCode
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border bg-muted/40 hover:bg-muted text-foreground'
                  }`}
                >
                  {b.batchCode}
                </button>
              ))}
            </div>
          ) : null}

          {scannerOpen ? (
            <div className="mt-2 rounded-lg border p-3">
              <QrScanner
                onResult={(code) => {
                  setScannerOpen(false)
                  setSearchQuery(code)
                  handleSearch(code)
                }}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Nếu không bật được camera: hãy cho phép quyền camera trong trình duyệt và chạy trên{' '}
                <code>localhost</code> (hoặc HTTPS).
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {notFound ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Không tìm thấy lô hàng với mã này</p>
          </CardContent>
        </Card>
      ) : null}

      {traceData ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Cột trái: Bản xem trước hồ sơ truy xuất hiển thị cho người thu mua */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-xs text-muted-foreground">
              <Lock className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong className="text-foreground">Bảo mật thương mại cho chủ trại:</strong> Trang
                QR công khai chỉ hiển thị thông tin quy cách, an toàn kháng sinh, chất lượng nước
                IoT, hành trình bàn giao và chứng nhận. Các thông tin nội bộ như{' '}
                <strong>đơn giá bán, tên mối mua, hệ số FCR và tỉ lệ hao hụt</strong> đã được ẩn
                triệt để từ tầng máy chủ.
              </span>
            </div>

            <BatchResult
              batch={traceData}
              onDeleteCertificate={handleDeleteCertificate}
            />
          </div>

          {/* Cột phải: Công cụ tác nghiệp nhanh cho người bán */}
          <div className="space-y-6">
            {/* 1. Tem QR & Chia sẻ nhanh */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-center text-base">Tem QR &amp; Chia sẻ nhanh</CardTitle>
                <CardDescription className="text-center text-xs">
                  Gửi qua Zalo hoặc in dán thùng xốp tại bờ ao
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center space-y-4">
                <div
                  ref={qrContainerRef}
                  className="rounded-xl border-2 border-dashed p-5 bg-white"
                >
                  <BatchQrCode batchCode={traceData.batch_code} size={156} />
                </div>
                <p className="text-sm font-bold font-mono text-primary">
                  {traceData.batch_code}
                </p>

                <div className="grid grid-cols-2 gap-2 w-full">
                  <Button variant="outline" size="sm" onClick={onCopyLink}>
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Copy link
                  </Button>
                  <Button variant="outline" size="sm" onClick={onDownloadQr}>
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Tải ảnh QR
                  </Button>
                  <Button size="sm" onClick={onPrintTicket}>
                    <Printer className="mr-1.5 h-3.5 w-3.5" />
                    In phiếu thùng
                  </Button>
                  <Button variant="secondary" size="sm" asChild>
                    <a
                      href={`/trace/${encodeURIComponent(traceData.batch_code)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                      Trang Public
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* 2. Cập nhật trạng thái & Mốc bàn giao */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Route className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Cập nhật bàn giao lô hàng</CardTitle>
                </div>
                <CardDescription className="text-xs">
                  Ghi nhận tình trạng hàng khi rời ao để phân định trách nhiệm vận chuyển
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-1.5">
                  <Label className="text-xs">Trạng thái hiện tại</Label>
                  <Select
                    value={traceData.status}
                    onValueChange={(val) =>
                      handleUpdateStatus(
                        val as 'pending' | 'processing' | 'shipped' | 'delivered'
                      )
                    }
                    disabled={submitting}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Chờ xử lý tại ao</SelectItem>
                      <SelectItem value="processing">Đang đóng gói / ướp đá</SelectItem>
                      <SelectItem value="shipped">Đang vận chuyển</SelectItem>
                      <SelectItem value="delivered">Đã bàn giao hoàn tất</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <form onSubmit={onSubmitTimeline} className="space-y-3 border-t pt-3">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Công đoạn bàn giao</Label>
                    <Select value={stage} onValueChange={setStage}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIMELINE_STAGES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="tl-location" className="text-xs">
                      Địa điểm / Phương tiện
                    </Label>
                    <Input
                      id="tl-location"
                      placeholder="VD: Bờ ao A01 / Xe lạnh 65C-128.90"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="tl-note" className="text-xs">
                      Ghi chú tình trạng &amp; bảo quản
                    </Label>
                    <Textarea
                      id="tl-note"
                      rows={2}
                      placeholder="VD: Hàng tươi sống, ướp đá vảy 4°C, niêm phong 10 thùng xốp"
                      value={timelineNote}
                      onChange={(e) => setTimelineNote(e.target.value)}
                    />
                  </div>

                  <Button type="submit" size="sm" className="w-full" disabled={submitting}>
                    <Plus className="mr-1.5 h-4 w-4" />
                    Ghi nhận mốc hành trình
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* 3. Đính kèm Chứng nhận / Phiếu test kháng sinh */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Chứng nhận &amp; Phiếu test</CardTitle>
                </div>
                <CardDescription className="text-xs">
                  Đính kèm VietGAP, ASC hoặc kết quả test kháng sinh để tăng giá trị lô hàng
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={onSubmitCert} className="space-y-3">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Loại chứng nhận / Phiếu kiểm nghiệm</Label>
                    <Select value={certType} onValueChange={setCertType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CERT_PRESETS.map((preset) => (
                          <SelectItem key={preset} value={preset}>
                            {preset}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="cert-issuer" className="text-xs">
                      Đơn vị cấp / Phòng kiểm nghiệm
                    </Label>
                    <Input
                      id="cert-issuer"
                      placeholder="VD: Trung tâm Chất lượng Nông Lâm Thủy sản"
                      value={issuedBy}
                      onChange={(e) => setIssuedBy(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="cert-date" className="text-xs">
                      Ngày cấp / Ngày test mẫu
                    </Label>
                    <Input
                      id="cert-date"
                      type="date"
                      value={issuedDate}
                      onChange={(e) => setIssuedDate(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="cert-url" className="text-xs">
                      Link ảnh / PDF minh chứng (tùy chọn)
                    </Label>
                    <Input
                      id="cert-url"
                      type="url"
                      placeholder="https://..."
                      value={fileUrl}
                      onChange={(e) => setFileUrl(e.target.value)}
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={submitting}
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Đính kèm vào lô hàng
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  )
}
