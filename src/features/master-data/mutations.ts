import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query'
import { masterDataKeys } from './keys'
import {
  createMasterOption,
  updateMasterOption,
  toggleMasterOptionStatus,
  deleteMasterOption,
  resetMasterData,
} from './api'
import type {
  CreateMasterDataInput,
  UpdateMasterDataInput,
  SingleMasterDataResponse,
  ResetMasterDataResponse,
} from './types'
import type { ApiError } from '@/lib/api'

/**
 * Mutation hook to create a new master data dropdown option.
 * Automatically invalidates master data query caches on success.
 */
export function useCreateMasterOption(): UseMutationResult<
  SingleMasterDataResponse,
  ApiError,
  CreateMasterDataInput
> {
  const queryClient = useQueryClient()

  return useMutation<SingleMasterDataResponse, ApiError, CreateMasterDataInput>({
    mutationFn: (input) => createMasterOption(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: masterDataKeys.all })
    },
  })
}

/**
 * Mutation hook to update an existing master data dropdown option.
 */
export function useUpdateMasterOption(): UseMutationResult<
  SingleMasterDataResponse,
  ApiError,
  { id: string; input: UpdateMasterDataInput }
> {
  const queryClient = useQueryClient()

  return useMutation<
    SingleMasterDataResponse,
    ApiError,
    { id: string; input: UpdateMasterDataInput }
  >({
    mutationFn: ({ id, input }) => updateMasterOption(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: masterDataKeys.all })
    },
  })
}

/**
 * Mutation hook to toggle the active status of a master data dropdown option.
 */
export function useToggleMasterOptionStatus(): UseMutationResult<
  SingleMasterDataResponse,
  ApiError,
  string
> {
  const queryClient = useQueryClient()

  return useMutation<SingleMasterDataResponse, ApiError, string>({
    mutationFn: (id) => toggleMasterOptionStatus(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: masterDataKeys.all })
    },
  })
}

/**
 * Mutation hook to delete a master data dropdown option.
 */
export function useDeleteMasterOption(): UseMutationResult<
  { success: boolean; message: string },
  ApiError,
  { id: string; force?: boolean }
> {
  const queryClient = useQueryClient()

  return useMutation<
    { success: boolean; message: string },
    ApiError,
    { id: string; force?: boolean }
  >({
    mutationFn: ({ id, force = false }) => deleteMasterOption(id, force),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: masterDataKeys.all })
    },
  })
}

/**
 * Mutation hook to reset master data to canonical defaults.
 */
export function useResetMasterData(): UseMutationResult<
  ResetMasterDataResponse,
  ApiError,
  void
> {
  const queryClient = useQueryClient()

  return useMutation<ResetMasterDataResponse, ApiError, void>({
    mutationFn: () => resetMasterData(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: masterDataKeys.all })
    },
  })
}
