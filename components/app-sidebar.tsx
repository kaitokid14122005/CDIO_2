'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { AuthService } from '@/services/auth.service'
import {
  Home,
  Waves,
  Sprout,
  BookOpen,
  Package,
  QrCode,
  Activity,
  ShieldCheck,
  BarChart3,
  Settings,
  Fish,
  LogOut,
  History,
  Store,
} from 'lucide-react'

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from '@/components/ui/sidebar'

const menuItems = [
  {
    title: 'Dashboard',
    url: '/dashboard',
    icon: Home,
  },
  {
    title: 'Trại & Ao',
    url: '/ponds',
    icon: Waves,
  },
  {
    title: 'Lịch sử ao đã xóa',
    url: '/pond-history',
    icon: History,
  },
  {
    title: 'Lô giống',
    url: '/stocking',
    icon: Sprout,
  },
  {
    title: 'Nhật ký',
    url: '/diary',
    icon: BookOpen,
  },
  {
    title: 'Thu hoạch',
    url: '/harvest',
    icon: Fish,
  },
  {
    title: 'Đơn Nhà hàng',
    url: '/restaurant-orders',
    icon: Store,
  },
  {
    title: 'Kho vật tư',
    url: '/inventory',
    icon: Package,
  },
  {
    title: 'Truy xuất',
    url: '/traceability',
    icon: QrCode,
  },
  {
    title: 'IoT 24/7',
    url: '/iot',
    icon: Activity,
  },
  {
    title: 'Bảo trì & An toàn IoT',
    url: '/iot-maintenance',
    icon: ShieldCheck,
  },
  {
    title: 'Báo cáo',
    url: '/reports',
    icon: BarChart3,
  },
  {
    title: 'Cài đặt',
    url: '/settings',
    icon: Settings,
  },
]

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    await AuthService.signOut()
    router.push('/login')
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Fish className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">AquaTrace</span>
                  <span className="text-xs text-muted-foreground">
                    Quản lý thủy sản
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Điều hướng</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={
                      pathname === item.url ||
                      (item.url !== '/dashboard' && pathname.startsWith(`${item.url}/`))
                    }
                    tooltip={item.title}
                  >
                    <Link href={item.url}>
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleLogout} className="text-destructive hover:text-destructive">
              <LogOut className="size-4" />
              <span>Đăng xuất</span>
            </SidebarMenuButton>
          </SidebarMenuItem>

        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
