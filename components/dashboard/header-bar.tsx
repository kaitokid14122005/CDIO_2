'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, AlertTriangle, Store, CheckCircle2 } from 'lucide-react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { ApiService } from '@/services/api'
import { supabase } from '@/lib/supabase'
import type { Alert } from '@/models/types'

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard Tổng quan',
  '/ponds': 'Quản lý Trại & Ao nuôi',
  '/pond-history': 'Lịch sử Ao đã xóa',
  '/stocking': 'Quản lý Lô giống',
  '/diary': 'Nhật ký Nuôi trồng',
  '/harvest': 'Thu hoạch & Lô hàng QR',
  '/restaurant-orders': 'Đơn Nhà hàng & Điều phối xe',
  '/inventory': 'Kho Vật tư',
  '/traceability': 'Truy xuất Nguồn gốc',
  '/iot': 'Giám sát Cảm biến IoT 24/7',
  '/iot-maintenance': 'Bảo trì & An toàn Điện IoT',
  '/reports': 'Báo cáo Thống kê',
  '/reports/detail': 'Chi tiết Báo cáo',
  '/settings': 'Cài đặt Hệ thống',
}

type PendingRestaurantOrderBrief = {
  id: string
  order_code: string
  restaurant_name: string
  species_name: string
  requested_weight_kg: number
}

export function DashboardHeaderBar() {
  const pathname = usePathname()
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [pendingOrders, setPendingOrders] = useState<PendingRestaurantOrderBrief[]>([])
  const [open, setOpen] = useState(false)

  const pageTitle =
    ROUTE_TITLES[pathname] ??
    (pathname.startsWith('/ponds/') ? 'Chi tiết Ao & Trợ lý Kỹ thuật' : 'Bảng điều khiển')

  const refreshNotifications = useCallback(async () => {
    try {
      const [alertsData, sessionRes] = await Promise.all([
        ApiService.getAlerts(),
        supabase.auth.getSession(),
      ])
      setAlerts(alertsData)

      const userId = sessionRes.data.session?.user?.id
      if (userId) {
        const { data: ordRows } = await supabase
          .from('restaurant_orders')
          .select('id, order_code, restaurant_name, species_name, requested_weight_kg, farm_user_id')
          .eq('status', 'pending')
          .order('created_at', { ascending: false })
          .limit(10)

        const mine = (ordRows ?? []).filter(
          (r: any) => !r.farm_user_id || r.farm_user_id === userId
        )
        setPendingOrders(mine as PendingRestaurantOrderBrief[])
      }
    } catch {
      // Ignore transient errors when offline or unauthenticated
    }
  }, [])

  useEffect(() => {
    refreshNotifications()

    const channel = supabase
      .channel('header-realtime-notifications')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alerts' },
        () => refreshNotifications()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'restaurant_orders' },
        () => refreshNotifications()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [refreshNotifications])

  const totalBadgeCount = alerts.length + pendingOrders.length

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem className="hidden sm:inline-flex">
            <BreadcrumbLink asChild>
              <Link href="/dashboard">AquaTrace</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:inline-flex" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium">{pageTitle}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="ml-auto flex items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              title="Thông báo cảnh báo IoT & Đơn Nhà hàng"
            >
              <Bell className="h-4 w-4" />
              {totalBadgeCount > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                  {totalBadgeCount > 9 ? '9+' : totalBadgeCount}
                </span>
              ) : null}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="border-b px-4 py-3">
              <p className="text-sm font-semibold">Trung tâm Thông báo Thời gian thực</p>
              <p className="text-xs text-muted-foreground">
                {alerts.length} cảnh báo nước IoT · {pendingOrders.length} đơn Nhà hàng chờ duyệt
              </p>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y">
              {totalBadgeCount === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-muted-foreground space-y-1.5">
                  <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto" />
                  <p>Tất cả ao nuôi ổn định &amp; không có đơn chờ xử lý.</p>
                </div>
              ) : (
                <>
                  {pendingOrders.map((ord) => (
                    <Link
                      key={ord.id}
                      href="/restaurant-orders"
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-muted/60 transition-colors"
                    >
                      <Store className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="text-xs space-y-0.5">
                        <p className="font-semibold text-foreground">
                          Đơn mới: {ord.restaurant_name}
                        </p>
                        <p className="text-muted-foreground">
                          Đặt {ord.requested_weight_kg} kg {ord.species_name} ({ord.order_code})
                        </p>
                      </div>
                    </Link>
                  ))}

                  {alerts.map((al) => (
                    <Link
                      key={al.id}
                      href={al.pondId ? `/ponds/${al.pondId}` : '/iot'}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-muted/60 transition-colors"
                    >
                      <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                      <div className="text-xs space-y-0.5">
                        <p className="font-semibold text-foreground">{al.pondName}</p>
                        <p className="text-muted-foreground">{al.message}</p>
                      </div>
                    </Link>
                  ))}
                </>
              )}
            </div>
          </PopoverContent>
        </Popover>

        <ThemeToggle />
      </div>
    </header>
  )
}
