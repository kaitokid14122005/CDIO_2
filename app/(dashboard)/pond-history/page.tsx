'use client'

import { useEffect, useState } from 'react'
import { History, Loader2, RotateCcw } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { ApiService } from '@/services/api'
import type { DeletedPondHistory } from '@/models/types'

const formatDate = (date?: Date | null) => date ? date.toLocaleDateString('vi-VN') : '-'

const STATUS_LABELS: Record<string, string> = {
  active: 'Đang nuôi',
  warning: 'Cảnh báo',
  resting: 'Đang nghỉ',
  cleaning: 'Đang vệ sinh',
  error: 'Lỗi',
}

export default function PondHistoryPage() {
  const [history, setHistory] = useState<DeletedPondHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [restoringId, setRestoringId] = useState<string | null>(null)

  const handleRestore = async (item: DeletedPondHistory) => {
    try {
      setRestoringId(item.originalPondId)
      setError(null)
      await ApiService.restorePond(item.originalPondId)
      setHistory((current) => current.map((entry) => entry.id === item.id ? { ...entry, isRestored: true } : entry))
    } catch (err) {
      console.error('Failed to restore pond:', err)
      setError('Không thể khôi phục ao. Hãy kiểm tra quyền truy cập và migration Supabase.')
    } finally {
      setRestoringId(null)
    }
  }

  useEffect(() => {
    ApiService.getDeletedPondHistory()
      .then(setHistory)
      .catch((err) => {
        console.error('Failed to load deleted pond history:', err)
        setError('Không thể tải lịch sử ao đã xóa. Hãy kiểm tra migration và quyền truy cập Supabase.')
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Lịch sử ao đã xóa</h1>
        <p className="text-muted-foreground">Xem lại thông tin các ao đã xóa khỏi hệ thống</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><History className="h-5 w-5" /> Danh sách lịch sử</CardTitle>
          <CardDescription>Dữ liệu được lưu từ thời điểm ao được xóa.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Đang tải...</div>
          ) : error ? (
            <p className="py-12 text-center text-sm text-destructive">{error}</p>
          ) : history.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">Chưa có ao nào được xóa.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã ao</TableHead>
                  <TableHead>Tên ao</TableHead>
                  <TableHead>Loại nuôi</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Diện tích</TableHead>
                  <TableHead>Ngày thả</TableHead>
                  <TableHead>Ngày xóa</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono">{item.code}</TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.speciesName || '-'}</TableCell>
                    <TableCell><Badge variant="outline">{item.status ? (STATUS_LABELS[item.status] || item.status) : '-'}</Badge></TableCell>
                    <TableCell>{item.area != null ? `${item.area.toLocaleString('vi-VN')} m2` : '-'}</TableCell>
                    <TableCell>{formatDate(item.stockingDate)}</TableCell>
                    <TableCell>{formatDate(item.deletedAt)}</TableCell>
                    <TableCell>
                      {item.isRestored ? (
                        <Badge variant="secondary">Đã khôi phục</Badge>
                      ) : (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-sm hover:bg-muted disabled:opacity-50"
                          onClick={() => handleRestore(item)}
                          disabled={restoringId !== null}
                        >
                          {restoringId === item.originalPondId && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {restoringId === item.originalPondId ? 'Đang khôi phục...' : <><RotateCcw className="h-3.5 w-3.5" /> Khôi phục</>}
                        </button>
                      )}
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