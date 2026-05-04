import { NextResponse } from 'next/server'
import { ApiService } from '@/services/api'
import { PondRepository } from '@/repositories/pond.repository'
import { HarvestRepository } from '@/repositories/harvest.repository'
import { DiaryRepository } from '@/repositories/diary.repository'
import { MasterDataRepository } from '@/repositories/master-data.repository'
import { InventoryRepository } from '@/repositories/inventory.repository'

export async function GET() {
  try {
    const [
      ponds,
      harvests,
      batches,
      species,
      feedTypes,
      medicines,
      feedingLogs,
      treatments,
      inventoryTransactions
    ] = await Promise.all([
      PondRepository.findAll(),
      HarvestRepository.findAll(),
      HarvestRepository.findAllBatches(),
      MasterDataRepository.findAllSpecies(),
      MasterDataRepository.findAllFeedTypes(),
      MasterDataRepository.findAllMedicines(),
      DiaryRepository.findFeedingLogsByRange(new Date(2000, 0, 1), new Date()),
      DiaryRepository.findAllTreatments(),
      InventoryRepository.findAll()
    ])

    return NextResponse.json({
      data: {
        ponds,
        harvests,
        batches,
        species,
        feedTypes,
        medicines,
        feedingLogs,
        treatments,
        inventoryTransactions
      }
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Failed to fetch detailed reports data', details: err?.message || 'Unknown error' },
      { status: 500 }
    )
  }
}
