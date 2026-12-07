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
  ShieldAlert,
  Truck,
  CheckCircle2,
  Timer,
  RefreshCcw,
  Waves,
  Ruler,
  Droplets,
  Thermometer,
  Activity,
  User,
  Utensils,
  Trash2,
  FlaskConical,
} from 'lucide-react'
import type { PublicBatchTrace } from '@/services/trace.service'

type BatchResultProps = {
  batch: PublicBatchTrace
  /** 'default' = primary colors (dashboard); 'white' = teal/white (public trace page) */
  variant?: 'default' | 'white'
  /** Optional handler in dashboard allowing the farm owner to remove a certificate */
  onDeleteCertificate?: (certId: string) => void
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
    label: 'Đang đóng gói / xử lý',
    icon: <RefreshCcw className="h-3.5 w-3.5" />,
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
    label: 'Đã bàn giao',
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    color: 'text-emerald-700 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500',
  },
}

const stageIconMap: Record<string, React.ReactNode> = {
  'Thu hoạch': <Fish className="h-4 w-4 text-blue-500" />,
  'Kiểm nghiệm': <FlaskConical className="h-4 w-4 text-teal-500" />,
  'Đóng gói': <Package className="h-4 w-4 text-violet-500" />,
  'Vận chuyển': <Truck className="h-4 w-4 text-amber-500" />,
  'Giao hàng': <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
}

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

const formatDateTime = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function InfoRow({
  icon,
  label,
  value,
  isWhite,
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
  isWhite: boolean
}) {
  return (
    <div
      className={`flex items-start gap-3 py-2.5 border-b last:border-0 ${
        isWhite ? 'border-gray-100' : 'border-border/50'
      }`}
    >
      <div
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
          isWhite ? 'bg-gray-50' : 'bg-muted'
        }`}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs mb-0.5 ${isWhite ? 'text-gray-400' : 'text-muted-foreground'}`}>
          {label}
        </p>
        <div className={`text-sm font-medium break-words ${isWhite ? 'text-gray-800' : ''}`}>
          {value}
        </div>
      </div>
    </div>
  )
}

function SectionHeader({
  icon,
  title,
  badge,
  isWhite,
}: {
  icon: React.ReactNode
  title: string
  badge?: React.ReactNode
  isWhite: boolean
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
      <div className="flex items-center gap-2.5">
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-xl ${
            isWhite ? 'bg-teal-50' : 'bg-primary/10'
          }`}
        >
          {icon}
        </div>
        <h3 className={`font-semibold text-base ${isWhite ? 'text-gray-800' : ''}`}>{title}</h3>
      </div>
      {badge}
    </div>
  )
}

export function BatchResult({
  batch,
  variant = 'default',
  onDeleteCertificate,
}: BatchResultProps) {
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
    ? 'rounded-2xl border border-gray-100 bg-white p-5 shadow-sm shadow-gray-100'
    : 'rounded-2xl border bg-card p-5 shadow-sm'

  const pondDisplay = batch.ponds
    ? [
        batch.ponds.name || batch.ponds.code,
        batch.ponds.code && batch.ponds.name && !batch.ponds.name.includes(batch.ponds.code)
          ? `(${batch.ponds.code})`
          : null,
        batch.ponds.area_m2 ? `· ${batch.ponds.area_m2.toLocaleString('vi-VN')} m²` : null,
      ]
        .filter(Boolean)
        .join(' ')
    : '-'

  const water = batch.water_quality
  const bio = batch.biosecurity

  return (
    <div className="space-y-4">
      {/* 1. Thông tin & Quy cách lô hàng */}
      <section className={sectionClass}>
        <SectionHeader
          icon={<Package className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
          title="Thông tin & Quy cách lô hàng"
          isWhite={isWhite}
          badge={
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${status.color} ${status.bg} ${status.border}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot} animate-pulse`} />
              {status.icon}
              {status.label}
            </span>
          }
        />

        <div>
          <InfoRow
            icon={<Package className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
            label="Mã lô hàng"
            value={
              <span
                className={`font-mono font-bold tracking-wide ${
                  isWhite ? 'text-teal-600' : 'text-primary'
                }`}
              >
                {batch.batch_code}
              </span>
            }
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Fish className="h-4 w-4 text-blue-500" />}
            label="Loài thủy sản"
            value={
              <span>
                {batch.species}
                {batch.scientific_name ? (
                  <span className="ml-1.5 text-xs italic text-muted-foreground font-normal">
                    ({batch.scientific_name})
                  </span>
                ) : null}
              </span>
            }
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Ruler className="h-4 w-4 text-emerald-500" />}
            label="Kích cỡ thương phẩm (Size)"
            value={
              batch.average_size && batch.average_size > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${
                      isWhite
                        ? 'bg-teal-50 text-teal-700 border border-teal-200'
                        : 'bg-primary/10 text-primary'
                    }`}
                  >
                    Size {batch.average_size} con/kg
                  </span>
                  {batch.avg_weight_gram ? (
                    <span className="text-xs text-muted-foreground font-normal">
                      (~{batch.avg_weight_gram} g/con)
                    </span>
                  ) : null}
                </div>
              ) : (
                'Chưa cập nhật quy cách'
              )
            }
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Scale className="h-4 w-4 text-violet-500" />}
            label="Sản lượng thu hoạch lô"
            value={`${Number(batch.weight_kg || 0).toLocaleString('vi-VN')} kg`}
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Waves className="h-4 w-4 text-cyan-500" />}
            label="Ao nuôi"
            value={pondDisplay}
            isWhite={isWhite}
          />
          <InfoRow
            icon={<CalendarDays className="h-4 w-4 text-indigo-500" />}
            label="Thời gian nuôi & Thả giống"
            value={
              batch.stocking_date ? (
                <span>
                  Thả ngày {formatDate(batch.stocking_date)}
                  {batch.culture_days ? (
                    <span
                      className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                        isWhite ? 'bg-indigo-50 text-indigo-700' : 'bg-muted text-foreground'
                      }`}
                    >
                      {batch.culture_days} ngày nuôi
                    </span>
                  ) : null}
                </span>
              ) : (
                'Chưa ghi nhận ngày thả'
              )
            }
            isWhite={isWhite}
          />
          <InfoRow
            icon={<CalendarDays className="h-4 w-4 text-amber-500" />}
            label="Ngày thu hoạch"
            value={formatDate(batch.harvest_date)}
            isWhite={isWhite}
          />
          {batch.feed_types && batch.feed_types.length > 0 ? (
            <InfoRow
              icon={<Utensils className="h-4 w-4 text-orange-500" />}
              label="Dòng thức ăn sử dụng trong vụ"
              value={batch.feed_types.join(', ')}
              isWhite={isWhite}
            />
          ) : null}
          {batch.quality_notes ? (
            <InfoRow
              icon={<FileText className="h-4 w-4 text-teal-500" />}
              label="Đánh giá cảm quan khi thu hoạch"
              value={batch.quality_notes}
              isWhite={isWhite}
            />
          ) : null}
        </div>
      </section>

      {/* 2. An toàn sinh học & Dư lượng kháng sinh */}
      {bio ? (
        <section className={sectionClass}>
          <SectionHeader
            icon={
              bio.withdrawal_compliant ? (
                <ShieldCheck
                  className={`h-4 w-4 ${isWhite ? 'text-emerald-600' : 'text-emerald-500'}`}
                />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-500" />
              )
            }
            title="An toàn sinh học & Kiểm soát kháng sinh"
            isWhite={isWhite}
            badge={
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  bio.withdrawal_compliant
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400'
                    : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400'
                }`}
              >
                {bio.antibiotic_free
                  ? 'Không dùng kháng sinh'
                  : bio.withdrawal_compliant
                  ? 'Đủ thời gian ngưng thuốc'
                  : 'Cần lưu ý ngưng thuốc'}
              </span>
            }
          />

          <div
            className={`rounded-xl border p-4 ${
              bio.withdrawal_compliant
                ? isWhite
                  ? 'border-emerald-100 bg-emerald-50/70'
                  : 'border-emerald-500/20 bg-emerald-500/5'
                : isWhite
                ? 'border-amber-200 bg-amber-50/70'
                : 'border-amber-500/20 bg-amber-500/5'
            }`}
          >
            <div className="flex items-start gap-3">
              {bio.withdrawal_compliant ? (
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-sm">
                <p
                  className={`font-semibold ${
                    bio.withdrawal_compliant
                      ? isWhite
                        ? 'text-emerald-900'
                        : 'text-emerald-600 dark:text-emerald-400'
                      : isWhite
                      ? 'text-amber-900'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {bio.summary}
                </p>
                <p className={`text-xs ${isWhite ? 'text-gray-600' : 'text-muted-foreground'}`}>
                  {bio.treatment_count === 0
                    ? 'Nhật ký ao nuôi không ghi nhận đợt điều trị hóa chất hay kháng sinh nào từ lúc thả giống đến khi thu hoạch.'
                    : `Ghi nhận ${bio.treatment_count} đợt chăm sóc/xử lý y tế trong vụ nuôi.${
                        bio.days_since_last_treatment != null
                          ? ` Đã ngưng xử lý ${bio.days_since_last_treatment} ngày trước khi thu hoạch.`
                          : ''
                      }`}
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. Môi trường nước vụ nuôi (IoT) */}
      {water ? (
        <section className={sectionClass}>
          <SectionHeader
            icon={<Activity className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
            title="Chất lượng nước vụ nuôi (IoT)"
            isWhite={isWhite}
            badge={
              water.reading_count > 0 ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    water.is_within_standard
                      ? 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  {water.is_within_standard ? 'Đạt ngưỡng an toàn' : 'Có dao động nhẹ'} ·{' '}
                  {water.reading_count} mẫu đo
                </span>
              ) : null
            }
          />

          {water.reading_count === 0 ? (
            <div
              className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm ${
                isWhite ? 'bg-gray-50 text-gray-500' : 'bg-muted/50 text-muted-foreground'
              }`}
            >
              <Droplets className="h-4 w-4 shrink-0" />
              <span>Chưa có bản ghi cảm biến IoT gắn trực tiếp với ao của lô hàng này.</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div
                  className={`rounded-xl border p-3 ${
                    isWhite ? 'border-gray-100 bg-gray-50/80' : 'border-border/60 bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                    <Droplets className="h-3.5 w-3.5 text-teal-500" />
                    <span>Độ pH TB</span>
                  </div>
                  <p className={`text-lg font-bold ${isWhite ? 'text-gray-900' : ''}`}>
                    {water.avg_ph ?? '-'}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Chuẩn: {water.thresholds.ph_min} – {water.thresholds.ph_max}
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3 ${
                    isWhite ? 'border-gray-100 bg-gray-50/80' : 'border-border/60 bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                    <Waves className="h-3.5 w-3.5 text-sky-500" />
                    <span>Oxy (DO) TB</span>
                  </div>
                  <p className={`text-lg font-bold ${isWhite ? 'text-gray-900' : ''}`}>
                    {water.avg_do != null ? `${water.avg_do} mg/L` : '-'}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Chuẩn: &ge; {water.thresholds.do_min} mg/L
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3 ${
                    isWhite ? 'border-gray-100 bg-gray-50/80' : 'border-border/60 bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                    <Thermometer className="h-3.5 w-3.5 text-amber-500" />
                    <span>Nhiệt độ TB</span>
                  </div>
                  <p className={`text-lg font-bold ${isWhite ? 'text-gray-900' : ''}`}>
                    {water.avg_temperature != null ? `${water.avg_temperature}°C` : '-'}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Chuẩn: {water.thresholds.temp_min} – {water.thresholds.temp_max}°C
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3 ${
                    isWhite ? 'border-gray-100 bg-gray-50/80' : 'border-border/60 bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                    <Activity className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Độ mặn TB</span>
                  </div>
                  <p className={`text-lg font-bold ${isWhite ? 'text-gray-900' : ''}`}>
                    {water.avg_salinity != null ? `${water.avg_salinity}‰` : '-'}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Nguồn:{' '}
                    {water.source === 'iot'
                      ? 'Cảm biến IoT'
                      : water.source === 'combined'
                      ? 'IoT + Nhật ký'
                      : 'Nhật ký đo'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : null}

      {/* 4. Nguồn gốc trang trại */}
      <section className={sectionClass}>
        <SectionHeader
          icon={<Building2 className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
          title="Nguồn gốc cơ sở nuôi"
          isWhite={isWhite}
        />
        <div>
          <InfoRow
            icon={<Building2 className="h-4 w-4 text-emerald-500" />}
            label="Tên trang trại / Hợp tác xã"
            value={batch.farms?.name || '-'}
            isWhite={isWhite}
          />
          {batch.farms?.manager ? (
            <InfoRow
              icon={<User className="h-4 w-4 text-indigo-500" />}
              label="Người đại diện / Quản lý"
              value={batch.farms.manager}
              isWhite={isWhite}
            />
          ) : null}
          <InfoRow
            icon={<MapPin className="h-4 w-4 text-rose-500" />}
            label="Địa chỉ vùng nuôi"
            value={batch.farms?.address || '-'}
            isWhite={isWhite}
          />
          <InfoRow
            icon={<Phone className="h-4 w-4 text-sky-500" />}
            label="Liên hệ xác minh lô hàng"
            value={
              batch.farms?.phone ? (
                <a
                  href={`tel:${batch.farms.phone}`}
                  className={`inline-flex items-center gap-1.5 underline-offset-2 hover:underline ${
                    isWhite ? 'text-teal-600 font-semibold' : 'text-primary font-semibold'
                  }`}
                >
                  {batch.farms.phone}
                </a>
              ) : (
                '-'
              )
            }
            isWhite={isWhite}
          />
        </div>
      </section>

      {/* 5. Hành trình bàn giao lô hàng */}
      <section className={sectionClass}>
        <SectionHeader
          icon={<Route className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
          title="Hành trình & Bàn giao lô hàng"
          isWhite={isWhite}
        />
        {(batch.batch_timeline || []).length === 0 ? (
          <div
            className={`flex items-center gap-3 rounded-xl px-4 py-4 text-sm ${
              isWhite ? 'bg-gray-50 text-gray-400' : 'bg-muted/50 text-muted-foreground'
            }`}
          >
            <Route className="h-4 w-4 shrink-0" />
            <span>Chưa có mốc bàn giao nào được ghi nhận</span>
          </div>
        ) : (
          <div className="relative ml-3.5">
            <div
              className={`absolute left-0 top-2 bottom-2 w-px bg-gradient-to-b to-transparent ${
                isWhite ? 'from-teal-400 via-teal-200' : 'from-primary/50 via-primary/20'
              }`}
            />

            <div className="space-y-4 pl-6">
              {(batch.batch_timeline || []).map((item) => {
                const stageIcon = stageIconMap[item.stage] ?? (
                  <div className="h-2 w-2 rounded-full bg-primary" />
                )
                return (
                  <div key={item.id} className="relative">
                    <div
                      className={`absolute -left-6 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 shadow-sm ${
                        isWhite ? 'bg-white border-teal-300' : 'bg-background border-primary/40'
                      }`}
                    >
                      <div
                        className={`h-1.5 w-1.5 rounded-full ${
                          isWhite ? 'bg-teal-500' : 'bg-primary'
                        }`}
                      />
                    </div>

                    <div
                      className={`rounded-xl border p-3.5 transition-colors ${
                        isWhite
                          ? 'border-gray-100 bg-gray-50/80 hover:border-teal-200'
                          : 'border-border/70 bg-background/60 backdrop-blur-sm hover:border-primary/30'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-md ${
                            isWhite ? 'bg-white border border-gray-100' : 'bg-muted'
                          }`}
                        >
                          {stageIcon}
                        </div>
                        <p className={`text-sm font-semibold ${isWhite ? 'text-black' : ''}`}>
                          {item.stage}
                        </p>
                        <div className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>{formatDateTime(item.created_at)}</span>
                        </div>
                      </div>
                      {item.location ? (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                          <MapPin className="h-3 w-3 text-rose-400 shrink-0" />
                          <span>{item.location}</span>
                        </div>
                      ) : null}
                      {item.note ? (
                        <div className="flex items-start gap-1.5 text-xs text-muted-foreground mt-1">
                          <FileText className="h-3 w-3 text-sky-400 shrink-0 mt-0.5" />
                          <span>{item.note}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>

      {/* 6. Chứng nhận chất lượng & Phiếu kiểm nghiệm */}
      <section className={sectionClass}>
        <SectionHeader
          icon={<Award className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />}
          title="Chứng nhận & Phiếu kiểm nghiệm"
          isWhite={isWhite}
        />
        {(batch.batch_certificates || []).length === 0 ? (
          <div
            className={`flex items-center gap-3 rounded-xl px-4 py-4 text-sm ${
              isWhite ? 'bg-gray-50 text-gray-400' : 'bg-muted/50 text-muted-foreground'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Chưa đính kèm chứng nhận hoặc phiếu test mẫu cho lô hàng này</span>
          </div>
        ) : (
          <div className="space-y-3">
            {(batch.batch_certificates || []).map((cert) => (
              <div
                key={cert.id}
                className={`rounded-xl border p-4 transition-colors ${
                  isWhite
                    ? 'border-gray-100 bg-gradient-to-r from-teal-50 to-transparent hover:border-teal-200'
                    : 'border-border/70 bg-gradient-to-r from-primary/5 to-transparent hover:border-primary/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isWhite ? 'bg-teal-50' : 'bg-primary/10'
                    }`}
                  >
                    <Award className={`h-5 w-5 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`font-semibold text-sm mb-1.5 ${isWhite ? 'text-black' : ''}`}>
                        {cert.cert_type || 'Chứng nhận chất lượng'}
                      </p>
                      {onDeleteCertificate ? (
                        <button
                          type="button"
                          onClick={() => onDeleteCertificate(cert.id)}
                          title="Xóa chứng nhận"
                          className="text-muted-foreground hover:text-destructive transition-colors p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Building2 className="h-3 w-3 text-violet-400 shrink-0" />
                        <span>Đơn vị cấp: {cert.issued_by || '-'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays className="h-3 w-3 text-amber-400 shrink-0" />
                        <span>Ngày cấp: {formatDate(cert.issued_date)}</span>
                      </div>
                    </div>
                    {cert.file_url ? (
                      <a
                        className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isWhite
                            ? 'bg-teal-50 text-teal-600 hover:bg-teal-100'
                            : 'bg-primary/10 text-primary hover:bg-primary/15'
                        }`}
                        href={cert.file_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Xem hồ sơ / phiếu kiểm nghiệm
                      </a>
                    ) : null}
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
