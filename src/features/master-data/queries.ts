import { queryOptions, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { masterDataKeys } from './keys'
import { getMasterData, getMasterCategories } from './api'
import type {
  MasterDataFilterParams,
  MasterDataListResponse,
  MasterCategoriesResponse,
} from './types'
import type { ApiError } from '@/lib/api'

/**
 * Reusable query options for master data prefetching, route loaders, and cache queries.
 */
export const masterDataQueries = {
  list: (filters?: MasterDataFilterParams) =>
    queryOptions<MasterDataListResponse, ApiError>({
      queryKey: masterDataKeys.list(filters),
      queryFn: ({ signal }) => getMasterData(filters, signal),
      staleTime: 60 * 1000,
    }),
  categories: () =>
    queryOptions<MasterCategoriesResponse, ApiError>({
      queryKey: masterDataKeys.categories(),
      queryFn: ({ signal }) => getMasterCategories(signal),
      staleTime: 60 * 1000,
    }),
}

/**
 * Hook to fetch filtered master data items.
 */
export function useMasterData(
  filters?: MasterDataFilterParams
): UseQueryResult<MasterDataListResponse, ApiError> {
  return useQuery(masterDataQueries.list(filters))
}

/**
 * Hook to fetch taxonomy metadata and counts for all 8 master data categories.
 */
export function useMasterCategories(): UseQueryResult<MasterCategoriesResponse, ApiError> {
  return useQuery(masterDataQueries.categories())
}
