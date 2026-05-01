'use client'

import { FileDown } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Harvest } from '@/models/types'
import { exportHarvestsToExcel } from '@/services/export'
import { formatPondLabel } from '@/utils/pond-label'

interface RecentHarvestsProps {
  harvests: Harvest[]
}

export function RecentHarvests({ harvests }: RecentHarvestsProps) {
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('vi-VN')
  }

  const handleExport = () => {
    exportHarvestsToExcel(harvests)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Thu hoạch gần nhất</CardTitle>
            <CardDescription>5 đợt thu hoạch gần đây nhất</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <FileDown className="mr-2 h-4 w-4" />
            Xuất Excel
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ngày</TableHead>
              <TableHead>Ao</TableHead>
              <TableHead className="text-right">Khối lượng</TableHead>
              <TableHead className="text-right">Kích cỡ</TableHead>
              <TableHead className="text-right">Tỉ lệ sống</TableHead>
              <TableHead className="text-right">FCR</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {harvests.map((harvest) => (
              <TableRow key={harvest.id}>
                <TableCell>{formatDate(harvest.harvestDate)}</TableCell>
                <TableCell>
                  {formatPondLabel({ pond: harvest.pond, pondId: harvest.pondId })}
                </TableCell>
                <TableCell className="text-right">
                  {harvest.totalWeight.toLocaleString()} kg
                </TableCell>
                <TableCell className="text-right">
                  {harvest.averageSize} con/kg
                </TableCell>
                <TableCell className="text-right">{harvest.survivalRate}%</TableCell>
                <TableCell className="text-right">{harvest.fcr.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
