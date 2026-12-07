import { getBatchTraceUrl } from '@/utils/batch'

export type PrintableBatchLabel = {
  batchCode: string
  species?: string | null
  weightKg?: number | null
  averageSize?: number | null
  harvestDate?: string | null
  pondLabel?: string | null
  farmName?: string | null
  farmPhone?: string | null
}

function formatDateVi(value?: string | Date | null): string {
  if (!value) return '-'
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export async function downloadQrElementAsPng(
  containerEl: HTMLElement | null,
  batchCode: string
): Promise<boolean> {
  if (!containerEl) return false
  const svgEl = containerEl.querySelector('svg')
  if (!svgEl) return false

  const clonedSvg = svgEl.cloneNode(true) as SVGSVGElement
  clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clonedSvg.setAttribute('width', '512')
  clonedSvg.setAttribute('height', '512')

  const svgData = new XMLSerializer().serializeToString(clonedSvg)
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = reject
      image.src = url
    })

    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 680
    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 44, 36, 512, 512)

    ctx.fillStyle = '#0f766e'
    ctx.font = 'bold 28px monospace'
    ctx.textAlign = 'center'
    ctx.fillText(batchCode, canvas.width / 2, 590)

    ctx.fillStyle = '#64748b'
    ctx.font = '18px sans-serif'
    ctx.fillText('AquaTrace · Quét mã truy xuất nguồn gốc', canvas.width / 2, 632)

    const pngUrl = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = pngUrl
    link.download = `QR-${batchCode}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    return true
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function printBatchQrLabel(
  containerEl: HTMLElement | null,
  info: PrintableBatchLabel
): boolean {
  const svgEl = containerEl?.querySelector('svg')
  if (!svgEl) return false

  const svgMarkup = new XMLSerializer().serializeToString(svgEl)
  const traceUrl = getBatchTraceUrl(info.batchCode)
  const printWin = window.open('', '_blank', 'width=520,height=680')
  if (!printWin) return false

  const sizeText =
    info.averageSize && info.averageSize > 0
      ? `${info.averageSize} con/kg (~${Math.round(1000 / info.averageSize)}g/con)`
      : 'Theo lô'
  const weightText =
    info.weightKg != null && info.weightKg > 0
      ? `${Number(info.weightKg).toLocaleString('vi-VN')} kg`
      : '-'

  printWin.document.write(`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Phiếu Truy Xuất ${info.batchCode}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #0f172a; }
    .ticket { border: 2px solid #0f766e; border-radius: 14px; padding: 20px; max-width: 420px; margin: 0 auto; }
    .header { text-align: center; border-bottom: 1px dashed #cbd5e1; padding-bottom: 12px; margin-bottom: 14px; }
    .brand { font-size: 20px; font-weight: 700; color: #0f766e; margin: 0; }
    .sub { font-size: 12px; color: #64748b; margin: 4px 0 0; }
    .qr-box { display: flex; justify-content: center; margin: 14px 0; }
    .qr-box svg { width: 180px; height: 180px; }
    .code { text-align: center; font-family: monospace; font-size: 18px; font-weight: 700; color: #0f766e; margin-bottom: 14px; }
    .rows { font-size: 13px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
    .row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #f1f5f9; gap: 12px; }
    .label { color: #64748b; }
    .val { font-weight: 600; text-align: right; }
    .footer { margin-top: 12px; text-align: center; font-size: 11px; color: #64748b; word-break: break-all; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="header">
      <p class="brand">AQUATRACE</p>
      <p class="sub">PHIẾU TRUY XUẤT NGUỒN GỐC THỦY SẢN</p>
    </div>
    <div class="qr-box">${svgMarkup}</div>
    <div class="code">${info.batchCode}</div>
    <div class="rows">
      ${info.species ? `<div class="row"><span class="label">Loài thủy sản:</span><span class="val">${info.species}</span></div>` : ''}
      <div class="row"><span class="label">Quy cách (Size):</span><span class="val">${sizeText}</span></div>
      <div class="row"><span class="label">Khối lượng lô:</span><span class="val">${weightText}</span></div>
      ${info.pondLabel ? `<div class="row"><span class="label">Ao nuôi:</span><span class="val">${info.pondLabel}</span></div>` : ''}
      <div class="row"><span class="label">Ngày thu hoạch:</span><span class="val">${formatDateVi(info.harvestDate)}</span></div>
      ${info.farmName ? `<div class="row"><span class="label">Cơ sở nuôi:</span><span class="val">${info.farmName}</span></div>` : ''}
      ${info.farmPhone ? `<div class="row"><span class="label">Liên hệ:</span><span class="val">${info.farmPhone}</span></div>` : ''}
    </div>
    <div class="footer">${traceUrl}</div>
  </div>
  <script>
    window.onload = function() { window.print(); };
  </script>
</body>
</html>`)
  printWin.document.close()
  return true
}

export async function copyBatchTraceLink(batchCode: string): Promise<string> {
  const url = getBatchTraceUrl(batchCode)
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(url)
  }
  return url
}
