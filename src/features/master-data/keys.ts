import type { MasterDataFilterParams } from './types'

export const masterDataKeys = {
  all: ['master-data'] as const,
  lists: () => [...masterDataKeys.all, 'list'] as const,
  list: (filters?: MasterDataFilterParams) =>
    [...masterDataKeys.lists(), filters ? { ...filters } : {}] as const,
  categories: () => [...masterDataKeys.all, 'categories'] as const,
  details: () => [...masterDataKeys.all, 'detail'] as const,
  detail: (id: string) => [...masterDataKeys.details(), id] as const,
}
