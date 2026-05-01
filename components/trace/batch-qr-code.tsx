'use client'

import { QRCodeSVG } from 'qrcode.react'
import { getBatchTraceUrl } from '@/utils/batch'

type BatchQrCodeProps = {
  batchCode: string
  size?: number
}

export function BatchQrCode({ batchCode, size = 200 }: BatchQrCodeProps) {
  return (
    <QRCodeSVG
      value={getBatchTraceUrl(batchCode)}
      size={size}
      includeMargin
    />
  )
}
