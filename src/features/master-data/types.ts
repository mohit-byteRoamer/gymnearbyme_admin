import { z } from 'zod'
import type {
  MasterDataItem as BaseMasterDataItem,
  MasterDataCategory as BaseMasterDataCategory,
  SubPanelTarget as BaseSubPanelTarget,
} from '@/types'

export const masterDataCategorySchema = z.enum([
  'amenities',
  'workout_types',
  'plan_durations',
  'localities',
  'trainer_certs',
  'refund_reasons',
  'support_categories',
  'kyc_documents',
])

export const subPanelTargetSchema = z.enum(['mobile', 'partner', 'admin', 'web'])

export const masterDataItemSchema = z.object({
  id: z.string(),
  category: masterDataCategorySchema,
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code / key is required'),
  description: z.string().optional(),
  targetPanels: z.array(subPanelTargetSchema).optional().default(['mobile', 'partner', 'admin', 'web']),
  icon: z.string().optional(),
  sortOrder: z.number().default(1),
  isActive: z.boolean().default(true),
  isSystem: z.boolean().optional().default(false),
  meta: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.string().default(() => new Date().toISOString()),
  updatedAt: z.string().default(() => new Date().toISOString()),
})

export const masterDataCategoryMetaSchema = z.object({
  key: masterDataCategorySchema,
  label: z.string(),
  description: z.string().optional().default(''),
  singularLabel: z.string().optional().default('Option'),
  totalCount: z.number().default(0),
  activeCount: z.number().default(0),
})

export const masterDataListResponseSchema = z.object({
  success: z.boolean(),
  count: z.number(),
  data: z.array(masterDataItemSchema),
})

export const masterCategoriesResponseSchema = z.object({
  success: z.boolean(),
  count: z.number(),
  data: z.array(masterDataCategoryMetaSchema),
})

export const createMasterDataInputSchema = z.object({
  category: masterDataCategorySchema,
  name: z.string().min(1, 'Name is required'),
  code: z.string().optional(),
  description: z.string().optional(),
  targetPanels: z.array(subPanelTargetSchema).optional(),
  icon: z.string().optional(),
  sortOrder: z.number().optional(),
  isActive: z.boolean().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
})

export const updateMasterDataInputSchema = createMasterDataInputSchema.partial()

export const singleMasterDataResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: masterDataItemSchema,
})

export const resetMasterDataResponseSchema = z.object({
  success: z.boolean(),
  count: z.number().optional(),
  message: z.string(),
})

export const masterDataFormSchema = z.object({
  category: masterDataCategorySchema,
  name: z
    .string()
    .trim()
    .min(2, 'Option name must be at least 2 characters')
    .max(60, 'Option name cannot exceed 60 characters')
    .regex(
      /^[a-zA-Z0-9][a-zA-Z0-9\s\-&(),./'+]*$/,
      'Name must start with a letter/number and contain valid characters'
    ),
  code: z
    .string()
    .trim()
    .max(50, 'System code cannot exceed 50 characters')
    .refine(
      (val) => !val || (val.length >= 2 && /^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(val)),
      'Code must be lowercase snake_case with 2-50 characters (e.g. option_key) or left empty to auto-generate'
    )
    .optional(),
  description: z
    .string()
    .trim()
    .max(300, 'Description cannot exceed 300 characters')
    .optional(),
  isActive: z.boolean(),
  sortOrder: z.number().int('Sort order must be an integer').min(1).max(999),
})

export type MasterDataFormData = z.infer<typeof masterDataFormSchema>

export const masterDataFilterParamsSchema = z.object({
  category: masterDataCategorySchema.optional(),
  targetPanel: subPanelTargetSchema.optional(),
  search: z.string().optional(),
  isActive: z.union([z.boolean(), z.enum(['true', 'false'])]).optional(),
})

export type MasterDataCategory = BaseMasterDataCategory
export type SubPanelTarget = BaseSubPanelTarget
export type MasterDataItem = BaseMasterDataItem
export type MasterDataCategoryMeta = z.infer<typeof masterDataCategoryMetaSchema>
export type MasterDataListResponse = {
  success: boolean
  count: number
  data: MasterDataItem[]
}
export type MasterDataApiResponse = MasterDataListResponse
export type MasterCategoriesResponse = z.infer<typeof masterCategoriesResponseSchema>
export type CreateMasterDataInput = z.infer<typeof createMasterDataInputSchema>
export type UpdateMasterDataInput = z.infer<typeof updateMasterDataInputSchema>
export type SingleMasterDataResponse = {
  success: boolean
  message?: string
  data: MasterDataItem
}
export type ResetMasterDataResponse = z.infer<typeof resetMasterDataResponseSchema>
export type MasterDataFilterParams = z.infer<typeof masterDataFilterParamsSchema>
