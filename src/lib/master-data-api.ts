import {
  getMasterData,
  getMasterCategories,
  createMasterOption,
  updateMasterOption,
  toggleMasterOptionStatus,
  deleteMasterOption,
  resetMasterData,
  type MasterDataFilterParams,
  type MasterDataItem,
  type MasterDataApiResponse,
  type SingleMasterDataResponse,
} from '@/features/master-data'

export type { MasterDataFilterParams, MasterDataItem, MasterDataApiResponse, SingleMasterDataResponse }

export async function fetchMasterDataApi(params?: MasterDataFilterParams): Promise<MasterDataItem[]> {
  const res = await getMasterData(params)
  return res.data
}

export async function fetchMasterCategoriesApi() {
  return getMasterCategories()
}

export async function createMasterItemApi(
  item: Omit<MasterDataItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<MasterDataItem> {
  const res = await createMasterOption(item)
  return res.data
}

export async function updateMasterItemApi(
  id: string,
  updates: Partial<MasterDataItem>
): Promise<MasterDataItem> {
  const res = await updateMasterOption(id, updates)
  return res.data
}

export async function toggleMasterItemStatusApi(id: string): Promise<MasterDataItem> {
  const res = await toggleMasterOptionStatus(id)
  return res.data
}

export async function deleteMasterItemApi(
  id: string,
  force = false
): Promise<{ success: boolean; message: string }> {
  return deleteMasterOption(id, force)
}

export async function resetMasterDataApi(): Promise<{ success: boolean; count?: number; message: string }> {
  return resetMasterData()
}
