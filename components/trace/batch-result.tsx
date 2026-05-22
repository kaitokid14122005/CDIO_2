'use client'

import {
  Package,
  Fish,
  Scale,
  CalendarDays,
  BadgeCheck,
  Building2,
  MapPin,
  Phone,
  Route,
  Clock,
  FileText,
  ExternalLink,
  Award,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Timer,
  RefreshCcw,
  Waves,
} from 'lucide-react'

type BatchTimelineItem = {
  id: string
  stage: string
  location?: string | null
  note?: string | null
  created_at: string
}

type BatchCertificate = {
  id: string
  cert_type?: string | null
  issued_by?: string | null
  issued_date?: string | null
  file_url?: string | null
}

type BatchResultData = {
  batch_code: string
  species: string
  weight_kg: number
  harvest_date: string
  status: string
  farms?: {
    name?: string | null
    address?: string | null
    phone?: string | null
  } | null
  batch_timeline?: BatchTimelineItem[]
  batch_certificates?: BatchCertificate[]
  ponds?: {
    code?: string | null
    name?: string | null
  } | null
}

type BatchResultProps = {
  batch: BatchResultData
  /** 'default' = primary colors (dashboard); 'white' = teal/white (public trace page) */
  variant?: 'default' | 'white'
}

type StatusConfig = {
  label: string
  icon: React.ReactNode
  color: string
  bg: string
  border: string
  dot: string
}

const statusConfig: Record<string, StatusConfig> = {
  pending: {
    label: 'Chờ xử lý',
    icon: <Timer className="h-3.5 w-3.5" />,
    color: 'text-amber-700 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500',
  },
  processing: {
    label: 'Đang xử lý',
    icon: <RefreshCcw className="h-3.5 w-3.5 animate-spin" />,
    color: 'text-blue-700 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    border: 'border-blue-200 dark:border-blue-800',
    dot: 'bg-blue-500',
  },
  shipped: {
    label: 'Đang vận chuyển',
    icon: <Truck className="h-3.5 w-3.5" />,
    color: 'text-violet-700 dark:text-violet-400',
    bg: 'bg-violet-50 dark:bg-violet-950/40',
    border: 'border-violet-200 dark:border-violet-800',
    dot: 'bg-violet-500',
  },
  delivered: {
    label: 'Đã giao',
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    color: 'text-emerald-700 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500',
  },
}

const stageIconMap: Record<string, React.ReactNode> = {
  'Thu hoạch': <Fish className="h-4 w-4 text-blue-500" />,
  'Đóng gói': <Package className="h-4 w-4 text-violet-500" />,
  'Vận chuyển': <Truck className="h-4 w-4 text-amber-500" />,
  'Giao hàng': <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
}

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function InfoRow({
  icon,
  label,
  value,
  isWhite
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
  isWhite: boolean
}) {
  return (
    <div className={`flex items-start gap-3 py-2.5 border-b last:border-0 ${isWhite ? 'border-gray-100' : 'border-border/50'}`}>
      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${isWhite ? 'bg-gray-50' : 'bg-muted'}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs mb-0.5 ${isWhite ? 'text-gray-400' : 'text-muted-foreground'}`}>{label}</p>
        <p className={`text-sm font-medium truncate ${isWhite ? 'text-gray-800' : ''}`}>{value}</p>
      </div>
    </div>
  )
}

function SectionHeader({ icon, title, isWhite }: { icon: React.ReactNode; title: string; isWhite: boolean }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${isWhite ? 'bg-teal-50' : 'bg-primary/10'}`}>
        {icon}
      </div>
      <h3 className={`font-semibold text-base ${isWhite ? 'text-gray-800' : ''}`}>{title}</h3>
    </div>
  )
}

export function BatchResult({ batch, variant = 'default' }: BatchResultProps) {
  const isWhite = variant === 'white'

  const status = statusConfig[batch.status] ?? {
    label: batch.status,
    icon: <BadgeCheck className="h-3.5 w-3.5" />,
    color: 'text-muted-foreground',
    bg: 'bg-muted',
    border: 'border-border',
    dot: 'bg-muted-foreground',
  }

  const sectionClass = isWhite
    ? "rounded-2xl border border-gray-100 bg-white p-5 shadow-sm shadow-gray-100"
    : "rounded-2xl border bg-card p-5 shadow-sm"

  return (
    <div className="space-y-4">
      {/* Batch Info */}
      <section className={sectionClass}>
        <SectionHeader
          icon={<Package className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
          title="Thông tin lô hàng"
          isWhite={isWhite}
        />
        <div className="divide-y divide-border/0">
          <InfoRow
            icon={<Package className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
            label="Mã lô hàng"
            value={
              <span className={`font-mono font-bold tracking-wide ${isWhite ? 'text-teal-600' : 'text-primary'}`}>
                {batch.batch_code}
              </span>
            }
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Fish className="h-4 w-4 text-blue-500" />}
            label="Loài thủy sản"
            value={batch.species}
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Scale className="h-4 w-4 text-violet-500" />}
            label="Trọng lượng"
            value={`${batch.weight_kg} kg`}
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Waves className="h-4 w-4 text-cyan-500" />}
            label="Ao nuôi"
            value={batch.ponds ? `${batch.ponds.name} (${batch.ponds.code})` : '-'}
            isWhite={isWhite}
          />
          <InfoRow
            icon={<CalendarDays className="h-4 w-4 text-amber-500" />}
            label="Ngày thu hoạch"
            value={formatDate(batch.harvest_date)}
            isWhite={isWhite}
          />
          <div className="flex items-start gap-3 pt-2.5">
            <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${isWhite ? 'bg-gray-50' : 'bg-muted'}`}>
              <BadgeCheck className={`h-4 w-4 ${isWhite ? 'text-gray-400' : 'text-muted-foreground'}`} />
            </div>
            <div className="flex-1">
              <p className={`text-xs mb-1 ${isWhite ? 'text-gray-400' : 'text-muted-foreground'}`}>Trạng thái</p>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${status.color} ${status.bg} ${status.border}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${status.dot} animate-pulse`} />
                {status.icon}
                {status.label}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Farm Info */}
      <section className={sectionClass}>
        <SectionHeader
          icon={<Building2 className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
          title="Nguồn gốc trang trại"
          isWhite={isWhite}
        />
        <div>
          <InfoRow
            icon={<Building2 className="h-4 w-4 text-emerald-500" />}
            label="Tên trang trại"
            value={batch.farms?.name || '-'}
            isWhite={isWhite}
          />
          <InfoRow
            icon={<MapPin className="h-4 w-4 text-rose-500" />}
            label="Địa chỉ"
            value={batch.farms?.address || '-'}
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Phone className="h-4 w-4 text-sky-500" />}
            label="Số điện thoại"
            value={batch.farms?.phone || '-'}
            isWhite={isWhite}
          />
        </div>
      </section>

      {/* Timeline */}
      <section className={sectionClass}>
        <SectionHeader
          icon={<Route className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
          title="Hành trình lô hàng"
          isWhite={isWhite}
        />
        {(batch.batch_timeline || []).length === 0 ? (
          <div className={`flex items-center gap-3 rounded-xl px-4 py-4 text-sm ${isWhite ? 'bg-gray-50 text-gray-400' : 'bg-muted/50 text-muted-foreground'}`}>
            <Route className="h-4 w-4 shrink-0" />
            <span>Chưa có dữ liệu hành trình</span>
          </div>
        ) : (
          <div className="relative ml-3.5">
            {/* vertical line */}
            <div className={`absolute left-0 top-2 bottom-2 w-px bg-gradient-to-b to-transparent ${isWhite ? 'from-teal-400 via-teal-200' : 'from-primary/50 via-primary/20'}`} />

            <div className="space-y-4 pl-6">
              {(batch.batch_timeline || []).map((item, idx) => {
                const stageIcon = stageIconMap[item.stage] ?? (
                  <div className="h-2 w-2 rounded-full bg-primary" />
                )
                return (
                  <div key={item.id} className="relative">
                    {/* dot */}
                    <div className={`absolute -left-6 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 shadow-sm ${isWhite ? 'bg-white border-teal-300' : 'bg-background border-primary/40'}`}>
                      <div className={`h-1.5 w-1.5 rounded-full ${isWhite ? 'bg-teal-500' : 'bg-primary'}`} />
                    </div>

                    <div className={`rounded-xl border p-3.5 transition-colors ${isWhite ? 'border-gray-100 bg-gray-50/80 hover:border-teal-200' : 'border-border/70 bg-background/60 backdrop-blur-sm hover:border-primary/30'}`}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className={`flex h-6 w-6 items-center justify-center rounded-md ${isWhite ? 'bg-white border border-gray-100' : 'bg-muted'}`}>
                          {stageIcon}
                        </div>
                        <p className={`text-sm font-semibold ${isWhite ? 'text-black' : ''}`}>{item.stage}</p>
                        <div className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>{formatDate(item.created_at)}</span>
                        </div>
                      </div>
                      {item.location && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                          <MapPin className="h-3 w-3 text-rose-400" />
                          <span>{item.location}</span>
                        </div>
                      )}
                      {item.note && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                          <FileText className="h-3 w-3 text-sky-400" />
                          <span>{item.note}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>

      {/* Certificates */}
      <section className={sectionClass}>
        <SectionHeader
          icon={<Award className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
          title="Chứng nhận chất lượng"
          isWhite={isWhite}
        />
        {(batch.batch_certificates || []).length === 0 ? (
          <div className={`flex items-center gap-3 rounded-xl px-4 py-4 text-sm ${isWhite ? 'bg-gray-50 text-gray-400' : 'bg-muted/50 text-muted-foreground'}`}>
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Chưa có chứng nhận</span>
          </div>
        ) : (
          <div className="space-y-3">
            {(batch.batch_certificates || []).map((cert) => (
              <div
                key={cert.id}
                className={`rounded-xl border p-4 transition-colors ${isWhite ? 'border-gray-100 bg-gradient-to-r from-teal-50 to-transparent hover:border-teal-200' : 'border-border/70 bg-gradient-to-r from-primary/5 to-transparent hover:border-primary/30'}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isWhite ? 'bg-teal-50' : 'bg-primary/10'}`}>
                    <Award className={`h-5 w-5 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold text-sm mb-2 ${isWhite ? 'text-black' : ''}`}>{cert.cert_type || 'Chứng nhận'}</p>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Building2 className="h-3 w-3 text-violet-400" />
                        <span>{cert.issued_by || '-'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays className="h-3 w-3 text-amber-400" />
                        <span>Ngày cấp: {formatDate(cert.issued_date)}</span>
                      </div>
                    </div>
                    {cert.file_url && (
                      <a
                        className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${isWhite ? 'bg-teal-50 text-teal-600 hover:bg-teal-100' : 'bg-primary/10 text-primary hover:bg-primary/15'}`}
                        href={cert.file_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Xem chứng nhận
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
