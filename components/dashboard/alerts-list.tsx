'use client'

import Link from 'next/link'
import { AlertTriangle, AlertCircle, ArrowUpRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Alert } from '@/models/types'

interface AlertsListProps {
  alerts: Alert[]
}

export function AlertsList({ alerts }: AlertsListProps) {
  const getAlertIcon = (severity: 'warning' | 'error') => {
    return severity === 'error' ? AlertCircle : AlertTriangle
  }

  const getAlertBadgeVariant = (severity: 'warning' | 'error') => {
    return severity === 'error' ? 'destructive' : 'secondary'
  }

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      ph: 'pH',
      do: 'DO',
      temperature: 'Nhiệt độ',
      salinity: 'Độ mặn',
    }
    return labels[type] || type
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-warning" />
          Cảnh báo thông số nước
        </CardTitle>
        <CardDescription>Ao có thông số vượt ngưỡng cảnh báo</CardDescription>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            Không có cảnh báo nào
          </p>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => {
              const Icon = getAlertIcon(alert.severity)
              return (
                <Link
                  key={alert.id}
                  href={alert.pondId ? `/ponds/${alert.pondId}` : '/iot'}
                  className="flex items-start gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors group"
                >
                  <Icon
                    className={`h-5 w-5 mt-0.5 ${alert.severity === 'error'
                        ? 'text-destructive'
                        : 'text-warning'
                      }`}
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium group-hover:text-primary transition-colors">{alert.pondName}</span>
                      <Badge variant={getAlertBadgeVariant(alert.severity)}>
                        {getTypeLabel(alert.type)}
                      </Badge>
                      <ArrowUpRight className="h-3.5 w-3.5 ml-auto text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {alert.message}: {alert.value.toFixed(2)} (Ngưỡng:{' '}
                      {alert.threshold.min} - {alert.threshold.max})
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
