'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { Html5QrcodeScanner, Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import {
  ScanLine,
  Zap,
  ShieldAlert,
  ImageUp,
  Camera,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

type QrScannerProps = {
  onResult: (code: string) => void
}

// ─────────────────────────────────────────────
//  Trích xuất mã lô từ payload QR (URL hoặc plain text)
// ─────────────────────────────────────────────
function extractCodeFromQrPayload(raw: string): string {
  const value = raw.trim()
  if (!value) return ''

  // Nếu là URL đầy đủ: https://host/trace/TS-202604-ABCD
  try {
    const url = new URL(value)
    const traceIndex = url.pathname.toLowerCase().indexOf('/trace/')
    if (traceIndex >= 0) {
      const code = decodeURIComponent(
        url.pathname.slice(traceIndex + '/trace/'.length)
      ).replace(/^\/+|\/+$/g, '')
      if (code) return code
    }

    const codeFromQuery = url.searchParams.get('code') || url.searchParams.get('batch') || ''
    if (codeFromQuery.trim()) return codeFromQuery.trim()

    const pathTail = decodeURIComponent(url.pathname).split('/').filter(Boolean).pop() || ''
    if (pathTail.trim()) return pathTail.trim()
  } catch {
    // Không phải URL, xử lý tiếp bên dưới
  }

  // Nếu là đường dẫn tương đối: /trace/XXX hoặc text thuần
  const normalized = value.replace(/^\/+|\/+$/g, '')
  const traceMatch = normalized.match(/(?:^|\/)trace\/([^/?#]+)/i)
  if (traceMatch?.[1]) return decodeURIComponent(traceMatch[1]).trim()

  return decodeURIComponent(normalized.split('/').pop() || normalized)
    .split(/[?#]/)[0]
    .trim()
}

/** Camera chỉ hoạt động trên HTTPS hoặc localhost */
function canUseCamera(): boolean {
  if (typeof window === 'undefined') return false
  const { protocol, hostname } = window.location
  return protocol === 'https:' || hostname === 'localhost' || hostname === '127.0.0.1'
}

// ─────────────────────────────────────────────
//  Chế độ 1: Quét bằng CAMERA (cần HTTPS)
// ─────────────────────────────────────────────
function CameraScanner({ onResult }: QrScannerProps) {
  const [scanning, setScanning] = useState(true)
  const scannerRef = useRef<Html5QrcodeScanner | null>(null)
  const doneRef = useRef(false)

  // Bọc onResult trong ref để tránh effect chạy lại khi parent re-render
  const onResultRef = useRef(onResult)
  useEffect(() => { onResultRef.current = onResult }, [onResult])

  useEffect(() => {
    doneRef.current = false

    const scanner = new Html5QrcodeScanner(
      'qr-reader-camera',
      {
        fps: 10,
        qrbox: { width: 240, height: 240 },
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      },
      /* verbose= */ false
    )
    scannerRef.current = scanner

    scanner.render(
      (decodedText) => {
        if (doneRef.current) return
        doneRef.current = true

        const code = extractCodeFromQrPayload(decodedText)
        if (!code) {
          doneRef.current = false
          return
        }

        setScanning(false)

        // 1. Dừng quét bằng pause để frame dừng ngay lập tức
        try {
          if (typeof scanner.pause === 'function') scanner.pause(true)
        } catch { /* ignore */ }

        // 2. Chờ clear() hoàn tất TRƯỚC KHI gọi onResult để tránh unmount DOM khi đang dọn dẹp camera
        scanner.clear()
          .then(() => {
            onResultRef.current(code)
          })
          .catch(() => {
            onResultRef.current(code)
          })
      },
      () => undefined
    )

    return () => {
      // Cleanup: dừng camera khi unmount
      if (scannerRef.current) {
        try {
          scannerRef.current.clear().catch(() => undefined)
        } catch { /* ignore */ }
      }
    }
  }, []) // chỉ chạy 1 lần khi mount

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Header */}
      <div className="flex items-center gap-2 text-primary">
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 animate-pulse">
          <Zap className="h-4 w-4 text-primary" />
        </div>
        <span className="text-sm font-semibold">
          {scanning ? 'Đang quét mã QR...' : 'Đã quét xong!'}
        </span>
        {scanning && (
          <span className="flex gap-0.5">
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:0ms]" />
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:150ms]" />
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:300ms]" />
          </span>
        )}
      </div>

      {/* Scanner viewport */}
      <div className="relative w-full">
        <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary rounded-tl-lg z-10 pointer-events-none" />
        <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-primary rounded-tr-lg z-10 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-primary rounded-bl-lg z-10 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary rounded-br-lg z-10 pointer-events-none" />
        {scanning && (
          <div className="absolute inset-x-2 top-8 z-10 pointer-events-none overflow-hidden" style={{ height: 'calc(100% - 4rem)' }}>
            <div
              className="w-full h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent opacity-80"
              style={{ animation: 'scanLine 2.5s ease-in-out infinite' }}
            />
          </div>
        )}
        <style>{`
          @keyframes scanLine {
            0% { transform: translateY(0); }
            50% { transform: translateY(120px); }
            100% { transform: translateY(0); }
          }
        `}</style>
        <div
          id="qr-reader-camera"
          className="w-full overflow-hidden rounded-xl [&_video]:rounded-xl [&_img]:hidden [&_button]:rounded-lg [&_button]:border-primary/30 [&_select]:rounded-lg [&_select]:border-border"
        />
      </div>

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 rounded-full px-3 py-1.5">
        <ScanLine className="h-3 w-3" />
        <span>Hướng camera vào mã QR để quét tự động</span>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
//  Chế độ 2: Tải ảnh QR (không cần HTTPS/Camera)
// ─────────────────────────────────────────────
function ImageScanner({ onResult }: QrScannerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const instanceRef = useRef<Html5Qrcode | null>(null)
  const workerDivId = 'qr-scanner-worker'

  // Cleanup instance khi unmount
  useEffect(() => {
    return () => {
      if (instanceRef.current) {
        try { instanceRef.current.clear() } catch { /* ignore */ }
        instanceRef.current = null
      }
    }
  }, [])

  const handleFile = useCallback(async (file: File) => {
    setStatus('scanning')
    setErrorMsg('')

    // Đảm bảo cleanup instance cũ nếu có
    if (instanceRef.current) {
      try { instanceRef.current.clear() } catch { /* ignore */ }
      instanceRef.current = null
    }

    // Đảm bảo div worker tồn tại trong DOM
    let workerDiv = document.getElementById(workerDivId)
    if (!workerDiv) {
      workerDiv = document.createElement('div')
      workerDiv.id = workerDivId
      workerDiv.style.display = 'none'
      document.body.appendChild(workerDiv)
    }

    const html5QrCode = new Html5Qrcode(workerDivId)
    instanceRef.current = html5QrCode

    try {
      const result = await html5QrCode.scanFile(file, /* showImage= */ false)

      // Dọn dẹp instance ngay sau khi scan xong
      try { html5QrCode.clear() } catch { /* ignore */ }
      instanceRef.current = null

      const code = extractCodeFromQrPayload(result)
      if (code) {
        setStatus('success')
        // Delay nhỏ để hiển thị trạng thái success trước khi navigate
        setTimeout(() => onResult(code), 500)
      } else {
        setStatus('error')
        setErrorMsg('Không đọc được mã từ ảnh. Vui lòng thử lại.')
      }
    } catch {
      try { html5QrCode.clear() } catch { /* ignore */ }
      instanceRef.current = null
      setStatus('error')
      setErrorMsg('Không tìm thấy mã QR trong ảnh. Vui lòng chọn ảnh rõ hơn.')
    }
  }, [onResult])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    // Reset input để có thể chọn cùng file lần nữa
    e.target.value = ''
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="hidden"
        id="qr-file-input"
      />

      {/* Upload zone */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={status === 'scanning'}
        className={`w-full rounded-2xl border-2 border-dashed p-8 flex flex-col items-center gap-3 transition-all duration-200 touch-manipulation
          ${status === 'success'
            ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30'
            : status === 'error'
            ? 'border-red-300 bg-red-50 dark:bg-red-950/30'
            : status === 'scanning'
            ? 'border-primary/40 bg-primary/5 cursor-wait'
            : 'border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 active:scale-[0.98]'
          }`}
      >
        {status === 'success' ? (
          <CheckCircle2 className="h-10 w-10 text-emerald-500" />
        ) : status === 'error' ? (
          <XCircle className="h-10 w-10 text-red-400" />
        ) : status === 'scanning' ? (
          <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <ImageUp className="h-7 w-7 text-primary" />
          </div>
        )}

        <div className="text-center">
          {status === 'success' && (
            <p className="text-sm font-semibold text-emerald-600">Quét thành công! Đang chuyển hướng...</p>
          )}
          {status === 'error' && (
            <p className="text-sm font-semibold text-red-500">{errorMsg}</p>
          )}
          {status === 'scanning' && (
            <p className="text-sm font-semibold text-primary">Đang phân tích ảnh...</p>
          )}
          {status === 'idle' && (
            <>
              <p className="text-sm font-semibold text-foreground">Chọn ảnh chứa mã QR</p>
              <p className="text-xs text-muted-foreground mt-1">
                Chụp ảnh mới hoặc chọn ảnh QR từ thư viện
              </p>
            </>
          )}
        </div>
      </button>

      {status === 'error' && (
        <button
          type="button"
          onClick={() => { setStatus('idle'); setErrorMsg('') }}
          className="text-xs text-primary underline underline-offset-2 touch-manipulation"
        >
          Thử lại
        </button>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
//  Component chính: tự chọn chế độ phù hợp
// ─────────────────────────────────────────────
export function QrScanner({ onResult }: QrScannerProps) {
  // Start with 'image' để tránh SSR hydration mismatch
  const [mode, setMode] = useState<'camera' | 'image'>('image')
  const [hasCamera, setHasCamera] = useState(false)

  useEffect(() => {
    const ok = canUseCamera()
    setHasCamera(ok)
    if (ok) setMode('camera')
  }, [])

  return (
    <div className="flex flex-col gap-4">
      {/* Warning banner nếu không có HTTPS */}
      {!hasCamera && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-4 py-3">
          <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Camera cần kết nối HTTPS
            </p>
            <p className="text-xs text-amber-600/80 dark:text-amber-500/80 mt-0.5">
              Trên mạng nội bộ HTTP, camera bị chặn. Hãy dùng chế độ <strong>tải ảnh</strong> bên dưới.
            </p>
          </div>
        </div>
      )}

      {/* Tab chuyển chế độ (chỉ hiện khi có HTTPS) */}
      {hasCamera && (
        <div className="flex rounded-xl border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors touch-manipulation
              ${mode === 'camera' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'}`}
          >
            <Camera className="h-4 w-4" />
            Camera trực tiếp
          </button>
          <button
            type="button"
            onClick={() => setMode('image')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors touch-manipulation
              ${mode === 'image' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'}`}
          >
            <ImageUp className="h-4 w-4" />
            Tải ảnh QR
          </button>
        </div>
      )}

      {/* Render đúng chế độ */}
      {mode === 'camera' ? (
        <CameraScanner onResult={onResult} />
      ) : (
        <ImageScanner onResult={onResult} />
      )}
    </div>
  )
}
