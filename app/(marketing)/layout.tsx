import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'AquaTrace - Quản lý trại nuôi thông minh',
  description: 'Nền tảng vận hành trang trại thủy sản chuẩn công nghiệp.',
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
