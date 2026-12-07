'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, type Variants } from 'framer-motion'
import {
  Activity, QrCode, ClipboardList, Smartphone, FileText,
  Thermometer, ArrowRight, MessageCircle, Send,
  FileSearch, Cpu, Search, Heart, ShieldCheck, SearchCode,
  Facebook, Twitter, Youtube, Instagram, Mail, LayoutDashboard
} from 'lucide-react'

// Data for sections
const coreFeatures = [
  {
    icon: ClipboardList,
    title: 'Quản lý kho số',
    description: 'Kiểm soát tồn kho thức ăn, thuốc thú y và vật tư trang trại một cách chặt chẽ, chống thất thoát.',
  },
  {
    icon: Smartphone,
    title: 'Đồng bộ đa thiết bị',
    description: 'Theo dõi trang trại mọi lúc mọi nơi trên điện thoại, máy tính bảng và desktop với bảo mật 2 lớp.',
  },
  {
    icon: FileText,
    title: 'Báo cáo tự động',
    description: 'Xuất báo cáo nhật ký nuôi điện tử nhanh chóng, đáp ứng các tiêu chuẩn VietGAP và GlobalGAP.',
  },
]

const operationalTech = [
  {
    icon: Heart,
    title: 'Cảm biến IoT 24/7',
    description: 'Tự động hóa việc đo nồng độ pH, Oxy, nhiệt độ và độ mặn với độ chính xác cao theo tiêu chuẩn ISO.',
  },
  {
    icon: ShieldCheck,
    title: 'Truy xuất Blockchain',
    description: 'Mỗi lô hàng được gắn mã định danh duy nhất, đảm bảo tính minh bạch từ lúc thả giống đến khi thu hoạch.',
  },
  {
    icon: SearchCode,
    title: 'Phân tích AI',
    description: 'Dự đoán rủi ro dịch bệnh và đưa ra khuyến nghị lượng thức ăn tối ưu giúp tiết kiệm chi phí 15-20%.',
  },
]

const steps = [
  {
    num: '01',
    icon: Cpu,
    title: 'Lắp đặt thiết bị',
    desc: 'Triển khai cảm biến IoT và kết nối Gateway trung tâm.',
  },
  {
    num: '02',
    icon: FileText,
    title: 'Số hóa nhật ký',
    desc: 'Khởi tạo hồ sơ lô nuôi và nhập liệu lịch trình chăm sóc.',
  },
  {
    num: '03',
    icon: Activity,
    title: 'Giám sát thông minh',
    desc: 'Nhận cảnh báo tức thời qua app khi có chỉ số bất thường.',
  },
  {
    num: '04',
    icon: QrCode,
    title: 'Chứng thực lô hàng',
    desc: 'Xuất mã QR truy xuất và hoàn tất hồ sơ xuất xưởng.',
  },
]

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
}

export default function LandingPage() {
  const router = useRouter()
  const [isScrolled, setIsScrolled] = useState(false)
  const [batchCode, setBatchCode] = useState('')

  const handleSearch = () => {
    const code = batchCode.trim().toUpperCase()
    if (!code) return
    router.push(`/trace/${encodeURIComponent(code)}`)
  }

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div className="min-h-screen bg-[#f8fbff] font-sans selection:bg-[#002855] selection:text-white">

      {/* Navbar */}
      <nav className={`fixed top-0 left-0 w-full z-[100] transition-all duration-500 ${isScrolled ? 'bg-[#002855]/95 backdrop-blur-md py-3 shadow-xl' : 'bg-[#002855] py-5'}`}>
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
          {/* Left: Logo */}
          <Link href="/" className="text-2xl md:text-3xl font-black text-white tracking-tighter italic">
            AquaTrace
          </Link>

          {/* Center: Nav Links */}
          <div className="absolute left-1/2 -translate-x-1/2 hidden lg:flex items-center gap-10 text-sm font-bold text-white/90">
            <a href="#features" className="hover:text-white transition-colors tracking-wide">Tính năng</a>
            <a href="#tech" className="hover:text-white transition-colors tracking-wide">Giải pháp</a>
            <a href="#contact" className="hover:text-white transition-colors tracking-wide">Liên hệ</a>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-3 md:gap-4">
            <Link href="/restaurants" className="hidden md:flex items-center gap-2 text-sm font-bold text-amber-300 hover:text-amber-200 transition-all px-5 py-2.5 rounded-full border border-amber-300/30 hover:border-amber-300/60 hover:bg-amber-400/10 active:scale-95">
              Đặt hàng Nhà hàng
            </Link>
            <a href="#check" className="hidden sm:flex items-center gap-2 text-sm font-bold text-white/90 hover:text-white transition-all px-5 py-2.5 rounded-full border border-white/20 hover:border-white/40 hover:bg-white/5 active:scale-95 group">
              <QrCode className="h-4 w-4 group-hover:rotate-12 transition-transform" />
              Tra cứu lô hàng
            </a>
            <Link href="/login" className="bg-[#003d82] hover:bg-[#004ca3] text-white px-6 py-2.5 rounded-full text-sm font-bold transition-all shadow-lg active:scale-95 border border-white/10">
              Đăng nhập
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative h-screen min-h-[800px] flex items-center justify-center overflow-hidden">
        {/* Background Overlay with Natural Lighting */}
        <div className="absolute inset-0 z-0">
          <img
            src="/ocean.png"
            alt="Vibrant Coral Reef"
            className="w-full h-full object-cover scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#002855]/60 via-transparent to-[#f8fbff]"></div>
          {/* Natural lighting reflections */}
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.1)_0%,transparent_50%)]"></div>
        </div>

        <div className="relative z-10 max-w-5xl mx-auto text-center px-6 mt-20">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-5xl md:text-7xl lg:text-8xl font-black text-white mb-8 leading-[1.1] tracking-tighter drop-shadow-2xl"
          >
            Quản lý trại nuôi <br />
            với <span className="text-[#fb923c]">độ chính xác cao</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-lg md:text-xl text-white/95 mb-12 max-w-3xl mx-auto leading-relaxed font-medium drop-shadow-lg"
          >
            Theo dõi từng ao nuôi, kiểm soát chất lượng nước, và truy xuất nguồn gốc bằng mã QR để đáp ứng tiêu chuẩn xuất khẩu quốc tế.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-6"
          >
            <Link href="/register" className="w-full sm:w-auto bg-[#fb923c] hover:bg-[#f97316] text-white px-10 py-4.5 rounded-full font-black text-lg transition-all transform hover:scale-105 shadow-[0_10px_40px_-10px_rgba(249,115,22,0.5)]">
              Dùng thử miễn phí
            </Link>
            <Link href="/restaurants" className="w-full sm:w-auto bg-white/10 backdrop-blur-md border-2 border-white/30 text-white px-10 py-4.5 rounded-full font-black text-lg hover:bg-white/20 transition-all">
              Đặt hàng Nhà hàng
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Operational Technology (6 Cards) */}
      <section id="tech" className="py-24 px-6 md:px-12 lg:px-20 bg-[#eaf4fa]">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-black text-[#001f3f] tracking-tight">
              Công nghệ vận hành
              <div className="w-14 h-1.5 bg-[#005c97] mt-4"></div>
            </h2>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid md:grid-cols-3 gap-6"
          >
            {[...operationalTech, ...coreFeatures].map((tech, idx) => (
              <motion.div
                variants={itemVariants}
                key={idx}
                className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-lg transition-shadow duration-300 border border-slate-50"
              >
                <tech.icon className="h-7 w-7 text-[#006bb3] mb-6" />
                <h3 className="text-lg font-bold text-[#001f3f] mb-3">{tech.title}</h3>
                <p className="text-slate-500 text-[15px] leading-relaxed">{tech.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Integration Process (Timeline) */}
      <section className="py-16 px-6 md:px-12 lg:px-20 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-24">
            <h2 className="text-4xl font-black tracking-tight mb-4 text-[#002855]">Quy trình tích hợp</h2>
            <p className="text-slate-500 font-medium text-sm">Đơn giản hóa quản lý — Tối đa hóa giá trị</p>
          </div>

          <div className="relative">
            {/* Connecting Line */}
            <div className="absolute top-12 left-[10%] right-[10%] h-[2px] bg-slate-100 hidden md:block"></div>

            <div className="grid md:grid-cols-4 gap-12 relative z-10">
              {steps.map((step, idx) => (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.2 }}
                  key={idx}
                  className="flex flex-col items-center text-center group"
                >
                  <div className="w-24 h-24 bg-white shadow-[0_15px_35px_-10px_rgba(0,0,0,0.08)] rounded-[1.5rem] flex items-center justify-center text-2xl font-black text-[#002855] mb-8 group-hover:-translate-y-2 transition-transform duration-500">
                    {step.num}
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-[#002855]">{step.title}</h3>
                  <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-[200px]">{step.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA (Batch Lookup) */}
      <section id="check" className="py-24 px-6 md:px-12 lg:px-20 relative">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-7xl mx-auto bg-[#002855] rounded-[40px] p-12 md:p-16 flex flex-col lg:flex-row items-center justify-between gap-12 relative overflow-hidden shadow-2xl"
        >
          {/* Subtle decoration */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3 pointer-events-none"></div>

          <div className="lg:w-1/2 text-white relative z-10">
            <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-6 leading-tight">
              Bạn có lô hàng cần kiểm tra?
            </h2>
            <p className="text-white/80 text-[15px] font-medium leading-relaxed max-w-xl">
              Chúng tôi cung cấp cổng thông tin công khai giúp người tiêu dùng và đối tác
              dễ dàng kiểm tra lịch sử nuôi trồng một cách minh bạch nhất.
            </p>
          </div>

          <div className="lg:w-1/2 w-full relative z-10 lg:pl-12">
            <div className="bg-white/10 p-2 rounded-xl border border-white/10 backdrop-blur-md flex flex-col sm:flex-row gap-2 relative">
              <input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Nhập mã lô hàng (VD: TS-202605-G0QG)"
                className="flex-1 bg-transparent text-white placeholder-white/50 px-4 py-3 outline-none font-medium text-sm"
              />
              <button
                onClick={handleSearch}
                className="bg-[#fb923c] hover:bg-[#f97316] text-white px-8 py-3 rounded-lg font-black text-sm transition-all transform hover:scale-105 shadow-[0_5px_20px_-5px_rgba(249,115,22,0.4)] whitespace-nowrap active:scale-95"
              >
                Tra cứu ngay
              </button>
            </div>
            <p className="text-white/60 text-xs mt-4 font-medium pl-1">
              Hoặc sử dụng ứng dụng di động để quét mã QR trên bao bì sản phẩm.
            </p>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0f172a] text-slate-400 pt-32 pb-16 px-6 md:px-12 lg:px-20 relative overflow-hidden">
        {/* Newsletter Section */}
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-16 mb-24 pb-24 border-b border-white/5">
          <div className="lg:col-span-5">
            <Link href="/" className="text-3xl font-black text-white italic tracking-tighter mb-8 block">
              AquaTrace
            </Link>
            <p className="text-lg font-medium leading-relaxed max-w-md mb-12">
              Kiến tạo hệ sinh thái nuôi trồng thủy sản bền vững dựa trên dữ liệu và sự minh bạch tuyệt đối.
            </p>
            <div className="flex gap-4">
              {[Facebook, Twitter, Youtube, Instagram].map((Icon, i) => (
                <button key={i} className="w-12 h-12 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-[#002855] hover:text-white transition-all">
                  <Icon size={20} />
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 grid grid-cols-2 gap-8">
            <div className="space-y-6">
              <h4 className="text-white font-black uppercase tracking-widest text-xs">Sản phẩm</h4>
              <ul className="space-y-4 text-sm font-bold">
                <li><a href="#" className="hover:text-white transition-colors">IoT Dashboard</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blockchain</a></li>
                <li><a href="#" className="hover:text-white transition-colors">AI Analysis</a></li>
              </ul>
            </div>
            <div className="space-y-6">
              <h4 className="text-white font-black uppercase tracking-widest text-xs">Công ty</h4>
              <ul className="space-y-4 text-sm font-bold">
                <li><a href="#" className="hover:text-white transition-colors">Về chúng tôi</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Bảo mật</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Liên hệ</a></li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-8">
            <h4 className="text-white font-black uppercase tracking-widest text-xs">Đăng ký bản tin</h4>
            <p className="text-sm font-medium">Nhận cập nhật về công nghệ nuôi trồng mới nhất hàng tuần.</p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Email của bạn"
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-[#fb923c] outline-none text-white transition-colors"
              />
              <button className="bg-white text-[#0f172a] p-3 rounded-xl hover:bg-slate-200 transition-colors">
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto flex flex-col md:row items-center justify-between gap-8 text-sm font-bold">
          <p>© 2024 AquaTrace. Submerged Precision Analytics.</p>
          <div className="flex gap-8 text-xs uppercase tracking-widest">
            <a href="#" className="hover:text-white">Vietnamese</a>
            <a href="#" className="hover:text-white">English</a>
          </div>
        </div>
      </footer>

      {/* Quick Trace / Restaurant Widget */}
      <Link
        href="/restaurants"
        className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-tr from-[#0f766e] to-[#0284c7] text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-[100] group"
      >
        <MessageCircle className="h-8 w-8 group-hover:rotate-12 transition-transform" />
        <div className="absolute bottom-full right-0 mb-4 bg-white text-[#002855] px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-xl pointer-events-none translate-y-2 group-hover:translate-y-0">
          Nhà hàng đặt thủy sản tươi sống
        </div>
      </Link>

    </div>
  )
}