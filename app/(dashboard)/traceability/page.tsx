'use client'

// ============================================
// VIEW: Traceability Page (Thin Shell)
// ============================================

import { Search, QrCode } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useTraceability } from '@/hooks/use-traceability'
import { BatchQrCode } from '@/components/trace/batch-qr-code'
import { BatchResult } from '@/components/trace/batch-result'
import { QrScanner } from '@/components/trace/qr-scanner'

export default function TraceabilityPage() {
  const {
    searchQuery, setSearchQuery, loading, traceData, notFound,
    handleSearch, handleKeyDown,
  } = useTraceability()
  const [scannerOpen, setScannerOpen] = useState(false)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Truy xuất nguồn gốc</h1>
        <p className="text-muted-foreground">Tìm kiếm và xem thông tin truy xuất nguồn gốc lô hàng</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tìm kiếm lô hàng</CardTitle>
          <CardDescription>Nhập mã lô hoặc scan mã QR để truy xuất thông tin</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Nhập mã lô hàng (VD: LOT-2025-0401-001)"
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
              <QrCode className="mr-2 h-4 w-4" />Scan QR
            </Button>
          </div>

          {scannerOpen && (
            <div className="mt-4 rounded-lg border p-3">
              <QrScanner
                onResult={(code) => {
                  setScannerOpen(false)
                  setSearchQuery(code)
                  handleSearch(code)
                }}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Nếu không bật được camera: hãy cho phép quyền camera trong trình duyệt và chạy trên `localhost` (hoặc HTTPS).
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {notFound && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Không tìm thấy lô hàng với mã này</p>
          </CardContent>
        </Card>
      )}

      {traceData && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <BatchResult batch={traceData} />
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle className="text-center">Mã QR</CardTitle></CardHeader>
              <CardContent className="flex flex-col items-center">
                <div className="rounded-lg border-2 border-dashed p-6 bg-white">
                  <div className="w-40 h-40 flex items-center justify-center">
                    <BatchQrCode batchCode={traceData.batch_code} size={128} />
                  </div>
                </div>
                <p className="mt-4 text-sm text-muted-foreground font-mono">{traceData.batch_code}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
