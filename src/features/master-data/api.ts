import { http } from '@/lib/api'
import {
  masterDataListResponseSchema,
  masterCategoriesResponseSchema,
  singleMasterDataResponseSchema,
  resetMasterDataResponseSchema,
  type MasterDataListResponse,
  type MasterCategoriesResponse,
  type CreateMasterDataInput,
  type UpdateMasterDataInput,
  type SingleMasterDataResponse,
  type ResetMasterDataResponse,
  type MasterDataFilterParams,
} from './types'

/**
 * Fetch dropdown options across all 8 categories with category, targetPanel, and search filtering.
 * Endpoint: GET /api/v1/master-data
 */
export async function getMasterData(
  filters?: MasterDataFilterParams,
  signal?: AbortSignal
): Promise<MasterDataListResponse> {
  const cleanParams: Record<string, string | boolean> = {}
  if (filters?.category) cleanParams.category = filters.category
  if (filters?.targetPanel) cleanParams.targetPanel = filters.targetPanel
  if (filters?.search) cleanParams.search = filters.search
  if (filters?.isActive !== undefined) cleanParams.isActive = filters.isActive

  return http.get<MasterDataListResponse>(
    '/master-data',
    {
      params: cleanParams,
      signal,
    },
    masterDataListResponseSchema
  )
}

/**
 * Returns taxonomy metadata and counts for all 8 supported master data categories.
 * Endpoint: GET /api/v1/master-data/categories
 */
export async function getMasterCategories(
  signal?: AbortSignal
): Promise<MasterCategoriesResponse> {
  return http.get<MasterCategoriesResponse>(
    '/master-data/categories',
    { signal },
    masterCategoriesResponseSchema
  )
}

/**
 * Adds a new dropdown option. Enforces unique code within category. Requires super_admin role.
 * Endpoint: POST /api/v1/master-data
 */
export async function createMasterOption(
  input: CreateMasterDataInput,
  signal?: AbortSignal
): Promise<SingleMasterDataResponse> {
  return http.post<SingleMasterDataResponse, CreateMasterDataInput>(
    '/master-data',
    input,
    { signal },
    singleMasterDataResponseSchema
  )
}

/**
 * Updates an existing master data dropdown option by ID. Requires super_admin role.
 * Endpoint: PATCH /api/v1/master-data/:id
 */
export async function updateMasterOption(
  id: string,
  input: UpdateMasterDataInput,
  signal?: AbortSignal
): Promise<SingleMasterDataResponse> {
  return http.patch<SingleMasterDataResponse, UpdateMasterDataInput>(
    `/master-data/${encodeURIComponent(id)}`,
    input,
    { signal },
    singleMasterDataResponseSchema
  )
}

/**
 * Toggles the active status of a master data dropdown option. Requires super_admin role.
 * Endpoint: PATCH /api/v1/master-data/:id/toggle
 */
export async function toggleMasterOptionStatus(
  id: string,
  signal?: AbortSignal
): Promise<SingleMasterDataResponse> {
  return http.patch<SingleMasterDataResponse>(
    `/master-data/${encodeURIComponent(id)}/toggle`,
    undefined,
    { signal },
    singleMasterDataResponseSchema
  )
}

/**
 * Deletes a master data dropdown option by ID. Requires super_admin role.
 * Endpoint: DELETE /api/v1/master-data/:id
 */
export async function deleteMasterOption(
  id: string,
  force = false,
  signal?: AbortSignal
): Promise<{ success: boolean; message: string }> {
  return http.delete<{ success: boolean; message: string }>(
    `/master-data/${encodeURIComponent(id)}${force ? '?force=true' : ''}`,
    { signal }
  )
}

/**
 * Restores all 62 canonical system master options across 8 categories. Requires super_admin role.
 * Endpoint: POST /api/v1/master-data/reset
 */
export async function resetMasterData(
  signal?: AbortSignal
): Promise<ResetMasterDataResponse> {
  return http.post<ResetMasterDataResponse>(
    '/master-data/reset',
    undefined,
    { signal },
    resetMasterDataResponseSchema
  )
}
