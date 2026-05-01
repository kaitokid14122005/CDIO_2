import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Xác thực - AquaTrace',
  description: 'Đăng nhập và Đăng ký hệ thống AquaTrace.',
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#E3F2FD] flex items-center justify-center p-4 sm:p-8 font-sans selection:bg-[#0077b6] selection:text-white">
      <div className="w-full max-w-[1200px] h-full sm:h-[800px] bg-[#FAFAFA] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col md:flex-row border border-slate-100">
        {children}
      </div>
    </div>
  )
}
