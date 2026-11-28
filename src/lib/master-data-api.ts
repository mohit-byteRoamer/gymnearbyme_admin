import { http } from '@/lib/api'
import { MasterDataItem, MasterDataCategory, SubPanelTarget } from '@/types'

export interface MasterDataApiResponse {
  success: boolean
  count: number
  data: MasterDataItem[]
}

export interface SingleMasterDataResponse {
  success: boolean
  message?: string
  data: MasterDataItem
}

export interface MasterDataFilterParams {
  category?: MasterDataCategory
  targetPanel?: SubPanelTarget
  isActive?: boolean | string
  search?: string
}

export async function fetchMasterDataApi(params?: MasterDataFilterParams): Promise<MasterDataItem[]> {
  const query = new URLSearchParams()
  if (params?.category) query.set('category', params.category)
  if (params?.targetPanel) query.set('targetPanel', params.targetPanel)
  if (params?.isActive !== undefined) query.set('isActive', String(params.isActive))
  if (params?.search) query.set('search', params.search)

  const qs = query.toString() ? `?${query.toString()}` : ''
  const res = await http.get<MasterDataApiResponse>(`/master-data${qs}`)
  return res.data
}

export async function createMasterItemApi(
  item: Omit<MasterDataItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<MasterDataItem> {
  const res = await http.post<SingleMasterDataResponse>('/master-data', item)
  return res.data
}

export async function updateMasterItemApi(
  id: string,
  updates: Partial<MasterDataItem>
): Promise<MasterDataItem> {
  const res = await http.patch<SingleMasterDataResponse>(`/master-data/${id}`, updates)
  return res.data
}

export async function toggleMasterItemStatusApi(id: string): Promise<MasterDataItem> {
  const res = await http.patch<SingleMasterDataResponse>(`/master-data/${id}/toggle`)
  return res.data
}

export async function deleteMasterItemApi(
  id: string,
  force = false
): Promise<{ success: boolean; message: string }> {
  const qs = force ? '?force=true' : ''
  return http.delete<{ success: boolean; message: string }>(`/master-data/${id}${qs}`)
}

export async function resetMasterDataApi(): Promise<{ success: boolean; count: number; message: string }> {
  return http.post<{ success: boolean; count: number; message: string }>('/master-data/reset')
}
