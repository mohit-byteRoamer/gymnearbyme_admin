import React, { useState, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { clsx } from 'clsx'
import {
  useMasterData,
  useMasterCategories,
  useCreateMasterOption,
  useUpdateMasterOption,
  useToggleMasterOptionStatus,
  useDeleteMasterOption,
  useResetMasterData,
  masterDataFormSchema,
  type MasterDataFormData,
  type MasterDataItem,
  type MasterDataCategory,
  type MasterDataCategoryMeta,
} from '@/features/master-data'
import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Plus,
  Search,
  Download,
  RotateCcw,
  Edit2,
  Trash2,
  FileText,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react'

export function MasterDataPage() {
  const { showToast } = useToast()

  // Tab & Filter States - defaults to 'all' as shown in live admin panel
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  // TanStack Query Hooks - Pure Live API Layer (ZERO static/dummy fallbacks)
  const {
    data: masterDataResponse,
    isLoading: isDataLoading,
    isError: isDataError,
    error: dataError,
    refetch: refetchMasterData,
  } = useMasterData()

  const {
    data: categoriesResponse,
    isLoading: isCategoriesLoading,
    refetch: refetchCategories,
  } = useMasterCategories()

  // TanStack Query Mutations - Real HTTP calls to backend endpoints
  const createOptionMutation = useCreateMasterOption()
  const updateOptionMutation = useUpdateMasterOption()
  const toggleStatusMutation = useToggleMasterOptionStatus()
  const deleteOptionMutation = useDeleteMasterOption()
  const resetDefaultsMutation = useResetMasterData()

  // Dialog & Modal States
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MasterDataItem | null>(null)
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<MasterDataItem | null>(null)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

  // React Hook Form with Zod validation (min, max, regex)
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MasterDataFormData>({
    resolver: zodResolver(masterDataFormSchema),
    mode: 'onChange',
    defaultValues: {
      category: 'amenities',
      name: '',
      code: '',
      description: '',
      isActive: true,
      sortOrder: 1,
    },
  })

  // Live master items directly from the backend API
  const allItems: MasterDataItem[] = useMemo(() => {
    return masterDataResponse?.data || []
  }, [masterDataResponse?.data])

  // Live categories directly from GET /api/v1/master-data/categories
  const liveCategories: MasterDataCategoryMeta[] = useMemo(() => {
    return categoriesResponse?.data || []
  }, [categoriesResponse?.data])

  // Total count across all categories
  const totalCount = useMemo(() => {
    if (liveCategories.length > 0) {
      return liveCategories.reduce((sum, c) => sum + (c.totalCount || 0), 0)
    }
    return allItems.length
  }, [liveCategories, allItems.length])

  // Current active category metadata
  const currentCategoryMeta = useMemo(() => {
    if (activeCategory === 'all') return null
    return liveCategories.find((c) => c.key === activeCategory) || null
  }, [activeCategory, liveCategories])

  // Current category singular label for action buttons
  const currentSingularName = currentCategoryMeta?.singularLabel || 'Option'

  // Filtered items based on active tab, search query, and status
  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      // Category tab filter
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false
      }
      // Status filter
      if (statusFilter === 'active' && !item.isActive) return false
      if (statusFilter === 'inactive' && item.isActive) return false

      // Search query filter (matches name, code, or description)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchName = item.name.toLowerCase().includes(q)
        const matchCode = item.code.toLowerCase().includes(q)
        const matchDesc = item.description?.toLowerCase().includes(q)
        if (!matchName && !matchCode && !matchDesc) return false
      }
      return true
    })
  }, [allItems, activeCategory, statusFilter, searchQuery])

  // Open modal for adding option
  const openAddModal = (categoryOverride?: MasterDataCategory) => {
    const defaultCat: MasterDataCategory =
      categoryOverride ||
      (activeCategory !== 'all' ? (activeCategory as MasterDataCategory) : liveCategories[0]?.key || 'amenities')
    setEditingItem(null)
    reset({
      category: defaultCat,
      name: '',
      code: '',
      description: '',
      sortOrder: allItems.filter((m) => m.category === defaultCat).length + 1,
      isActive: true,
    })
    setIsModalOpen(true)
  }

  // Open modal for editing option
  const openEditModal = (item: MasterDataItem) => {
    setEditingItem(item)
    reset({
      category: item.category,
      name: item.name,
      code: item.code,
      description: item.description || '',
      sortOrder: item.sortOrder || 1,
      isActive: item.isActive,
    })
    setIsModalOpen(true)
  }

  // Form submit handler with React Hook Form + Zod
  const onFormSubmit = handleSubmit(async (data: MasterDataFormData) => {
    try {
      if (editingItem) {
        await updateOptionMutation.mutateAsync({
          id: editingItem.id,
          input: {
            category: data.category,
            name: data.name,
            code: data.code || editingItem.code,
            description: data.description || '',
            sortOrder: data.sortOrder,
            isActive: data.isActive,
          },
        })
        showToast({
          type: 'success',
          title: 'Option Updated',
          message: `Master option "${data.name}" updated successfully via API.`,
        })
      } else {
        await createOptionMutation.mutateAsync({
          category: data.category,
          name: data.name,
          code: data.code || undefined,
          description: data.description || '',
          targetPanels: ['mobile', 'partner', 'admin', 'web'],
          sortOrder: data.sortOrder,
          isActive: data.isActive,
        })
        showToast({
          type: 'success',
          title: 'Option Created',
          message: `Master option "${data.name}" created successfully via API.`,
        })
      }
      setIsModalOpen(false)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save master option.'
      showToast({
        type: 'error',
        title: editingItem ? 'Update Failed' : 'Creation Failed',
        message: msg,
      })
    }
  })

  // Toggle active status via PATCH /api/v1/master-data/:id/toggle
  const handleToggleStatus = async (item: MasterDataItem) => {
    try {
      await toggleStatusMutation.mutateAsync(item.id)
      showToast({
        type: 'success',
        title: 'Status Updated',
        message: `"${item.name}" is now ${!item.isActive ? 'Active' : 'Inactive'}.`,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update status on server.'
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: msg,
      })
    }
  }

  // Delete option via DELETE /api/v1/master-data/:id
  const handleDeleteItem = async () => {
    if (!deleteConfirmItem) return
    const target = deleteConfirmItem
    try {
      await deleteOptionMutation.mutateAsync({ id: target.id, force: true })
      showToast({
        type: 'success',
        title: 'Option Deleted',
        message: `Deleted "${target.name}" from ${target.category} on server.`,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete option from server.'
      showToast({
        type: 'error',
        title: 'Deletion Failed',
        message: msg,
      })
    } finally {
      setDeleteConfirmItem(null)
    }
  }

  // Reset defaults via POST /api/v1/master-data/reset
  const handleResetDefaults = async () => {
    try {
      const res = await resetDefaultsMutation.mutateAsync()
      showToast({
        type: 'success',
        title: 'Defaults Restored',
        message: res.message || 'Restored all 62 canonical system master options across 8 categories.',
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reset defaults on server.'
      showToast({
        type: 'error',
        title: 'Reset Failed',
        message: msg,
      })
    } finally {
      setResetConfirmOpen(false)
    }
  }

  // Export CSV handler (exports live API data)
  const handleExportCSV = () => {
    const headers = ['Category', 'Name', 'Code', 'Status', 'SortOrder', 'Description']
    const rows = allItems.map((item) => [
      item.category,
      `"${item.name.replace(/"/g, '""')}"`,
      item.code,
      item.isActive ? 'Active' : 'Inactive',
      item.sortOrder,
      `"${(item.description || '').replace(/"/g, '""')}"`,
    ])
    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `gymapp-master-data-live-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return (
    <div className="space-y-6 font-roboto">
      {/* Top Header: Title + Global Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <PageHeader
            title="Master Data"
            description="Manage reference data and dropdown options across the platform."
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={allItems.length === 0}
            className="flex items-center gap-1.5 text-xs"
            title="Download live master data CSV from backend"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setResetConfirmOpen(true)}
            disabled={resetDefaultsMutation.isPending}
            className="flex items-center gap-1.5 text-xs text-textMuted hover:text-danger"
            title="Restore canonical defaults via API"
          >
            {resetDefaultsMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
            Reset Defaults
          </Button>

          <Button
            onClick={() => openAddModal()}
            size="sm"
            className="flex items-center gap-1.5 bg-primary hover:bg-primaryHover text-white font-medium shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Add Master Option
          </Button>
        </div>
      </div>

      {/* Backend API Error Banner */}
      {isDataError && (
        <div className="p-4 rounded-card bg-dangerBg border border-dangerText/20 text-dangerText text-xs flex items-center justify-between shadow-subtle">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium text-sm">Failed to connect to backend Master Data API</p>
              <p className="text-xs text-dangerText/80 mt-0.5">
                {dataError?.message || 'The server could not be reached. No dummy data is being displayed.'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refetchMasterData()
              void refetchCategories()
            }}
            className="h-8 px-3 text-xs flex items-center gap-1.5 border-dangerText/30 bg-surface text-dangerText hover:bg-dangerText/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Main Category Tabs - dynamically built from GET /api/v1/master-data/categories */}
      <Tabs value={activeCategory} onValueChange={setActiveCategory}>
        <TabsList className="flex items-center gap-2 sm:gap-4 border-b border-border bg-transparent p-0 overflow-x-auto no-scrollbar scrollbar-none w-full select-none">
          <TabsTrigger value="all" className="whitespace-nowrap text-sm">
            All Options ({totalCount})
          </TabsTrigger>

          {isCategoriesLoading && liveCategories.length === 0 ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={`tab-skel-${i}`} className="py-2 px-3">
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
            ))
          ) : (
            liveCategories.map((cat) => (
              <TabsTrigger key={cat.key} value={cat.key} className="whitespace-nowrap text-sm">
                {cat.label} ({cat.totalCount})
              </TabsTrigger>
            ))
          )}
        </TabsList>

        {/* Tab Content Panel */}
        <div className="mt-4 space-y-4">
          {/* Category Panel Header & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-card bg-surface border border-border">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-text truncate">
                {currentCategoryMeta ? currentCategoryMeta.label : 'All Master Data Options'}
              </h2>
              <p className="text-xs text-textMuted mt-0.5">
                {currentCategoryMeta
                  ? currentCategoryMeta.description || 'Live dropdown configuration options for this category.'
                  : 'Review and manage all system dropdown values and classifications.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                onClick={() => openAddModal(currentCategoryMeta ? currentCategoryMeta.key : undefined)}
                size="sm"
                className="flex items-center gap-1.5 bg-primary hover:bg-primaryHover text-white font-medium shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Add {currentSingularName}
              </Button>
            </div>
          </div>

          {/* Search & Status Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-textMuted" />
              <Input
                type="text"
                placeholder={`Search ${currentCategoryMeta ? currentCategoryMeta.label.toLowerCase() : 'options'} by name or key...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-sm w-full bg-surface border-border"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-textMuted hover:text-text"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-textMuted whitespace-nowrap">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                className="h-9 px-3 rounded-control border border-border bg-surface text-xs text-text focus:outline-none focus:ring-1 focus:ring-primary min-w-[130px]"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>
          </div>

          {/* Live Data Table */}
          <Card className="bg-surface border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-background/50 text-xs font-semibold text-textMuted uppercase tracking-wider">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">Option Name &amp; Key</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isDataLoading && allItems.length === 0 ? (
                    // Skeleton Loading state
                    Array.from({ length: 6 }).map((_, i) => (
                      <tr key={`skeleton-${i}`} className="animate-pulse">
                        <td className="py-3 px-4 text-center">
                          <Skeleton className="h-4 w-6 mx-auto rounded" />
                        </td>
                        <td className="py-3 px-4">
                          <Skeleton className="h-4 w-40 rounded mb-1" />
                          <Skeleton className="h-3 w-24 rounded" />
                        </td>
                        <td className="py-3 px-4">
                          <Skeleton className="h-5 w-28 rounded-full" />
                        </td>
                        <td className="py-3 px-4">
                          <Skeleton className="h-4 w-64 rounded" />
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Skeleton className="h-5 w-16 mx-auto rounded-full" />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Skeleton className="h-7 w-20 ml-auto rounded" />
                        </td>
                      </tr>
                    ))
                  ) : filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-textMuted">
                        <FileText className="h-8 w-8 mx-auto text-textSubtle mb-2 opacity-50" />
                        <p className="font-medium text-sm">
                          {isDataError
                            ? 'Unable to load options due to network error.'
                            : 'No master data options found.'}
                        </p>
                        <p className="text-xs text-textSubtle mt-1">
                          {isDataError
                            ? 'Please click Retry above to reconnect to the API.'
                            : 'Click "+ Add Option" above to create an entry in the backend.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item, idx) => {
                      const catMeta = liveCategories.find((c) => c.key === item.category)
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-background/40 transition-colors group"
                        >
                          <td className="py-3 px-4 text-xs text-textMuted text-center font-mono">
                            {item.sortOrder || idx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="font-medium text-text text-sm">
                                {item.name}
                              </span>
                              <span className="text-xs text-textMuted font-mono">
                                {item.code}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant="blue" className="text-xs whitespace-nowrap">
                              {catMeta?.label || item.category}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className="text-xs text-textMuted line-clamp-2 max-w-md block"
                              title={item.description}
                            >
                              {item.description || (
                                <span className="text-textSubtle italic">No description</span>
                              )}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => void handleToggleStatus(item)}
                              disabled={toggleStatusMutation.isPending}
                              className="cursor-pointer focus:outline-none"
                              title={item.isActive ? 'Click to disable' : 'Click to enable'}
                            >
                              <Badge variant={item.isActive ? 'green' : 'grey'}>
                                {item.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditModal(item)}
                                className="h-7 px-2.5 text-xs"
                                title="Edit option"
                              >
                                <Edit2 className="h-3.5 w-3.5 mr-1" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setDeleteConfirmItem(item)}
                                className="h-7 w-7 p-0 text-textMuted hover:text-danger hover:bg-danger/10"
                                title="Delete option"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-3 border-t border-border bg-background/50 flex items-center justify-between text-xs text-textMuted">
              <span>
                Showing {filteredItems.length} of {allItems.length} options
                {isDataLoading && (
                  <span className="ml-2 text-primary font-medium">(Updating from API...)</span>
                )}
              </span>
              <span>Live API synchronization active</span>
            </div>
          </Card>
        </div>
      </Tabs>

      {/* Add / Edit Master Option Modal with React Hook Form + Zod Validation */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md bg-surface font-roboto">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? 'Edit Master Option' : `Add New ${currentSingularName}`}
            </DialogTitle>
            <DialogDescription>
              Enter the option label and identifier key for this dropdown value.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onFormSubmit} className="space-y-4 pt-2">
            <input type="hidden" {...register('sortOrder', { valueAsNumber: true })} />
            {/* Category Select */}
            <div className="space-y-1">
              <label
                className={clsx(
                  'block text-xs font-medium',
                  errors.category ? 'text-red-600' : 'text-text'
                )}
              >
                Category
              </label>
              <select
                {...register('category')}
                className={clsx(
                  'w-full h-9 rounded-control border px-3 text-sm text-text focus:outline-none transition-colors',
                  errors.category
                    ? 'border-red-500 bg-red-50/20 focus:ring-2 focus:ring-red-500/20'
                    : 'border-border bg-background focus:ring-1 focus:ring-primary'
                )}
                disabled={Boolean(editingItem)}
              >
                {liveCategories.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1.5 font-medium">
                  <AlertCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                  {errors.category.message}
                </p>
              )}
            </div>

            {/* Unique ID Badge (shown when editing existing option) */}
            {editingItem && (
              <div className="flex items-center justify-between text-[11px] text-textSubtle bg-background/50 px-3 py-2 rounded border border-border">
                <span>Unique ID: <strong className="font-mono text-text">{editingItem.id}</strong></span>
                {editingItem.code && (
                  <span>Code: <strong className="font-mono text-text">{editingItem.code}</strong></span>
                )}
              </div>
            )}

            {/* Option Label / Name (min 2, max 60, regex) */}
            <div className="space-y-1">
              <label
                className={clsx(
                  'block text-xs font-medium',
                  errors.name ? 'text-red-600' : 'text-text'
                )}
              >
                Option Label / Name
              </label>
              <Input
                {...register('name')}
                type="text"
                error={Boolean(errors.name)}
                placeholder="e.g. Option Name"
                autoFocus
              />
              {errors.name ? (
                <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1.5 font-medium">
                  <AlertCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                  {errors.name.message}
                </p>
              ) : (
                <span className="text-[11px] text-textSubtle block">
                  Between 2 and 60 characters. Must start with a letter or number.
                </span>
              )}
            </div>

            {/* Description (Optional, max 300 chars) */}
            <div className="space-y-1">
              <label
                className={clsx(
                  'block text-xs font-medium',
                  errors.description ? 'text-red-600' : 'text-text'
                )}
              >
                Description (Optional)
              </label>
              <Input
                {...register('description')}
                type="text"
                error={Boolean(errors.description)}
                placeholder="Short explanation or helper text (max 300 characters)..."
              />
              {errors.description && (
                <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1.5 font-medium">
                  <AlertCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Status Checkbox */}
            <div className="pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-text cursor-pointer select-none">
                <input
                  {...register('isActive')}
                  type="checkbox"
                  className="h-4 w-4 rounded-control border-border text-primary focus:ring-primary"
                />
                <span>Active and available in dropdowns</span>
              </label>
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createOptionMutation.isPending || updateOptionMutation.isPending || isSubmitting}
                className="bg-primary text-white flex items-center gap-1.5"
              >
                {(createOptionMutation.isPending || updateOptionMutation.isPending || isSubmitting) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                {editingItem ? 'Save Changes' : 'Create Option'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog
        open={Boolean(deleteConfirmItem)}
        onOpenChange={(open) => !open && setDeleteConfirmItem(null)}
      >
        <DialogContent className="max-w-md bg-surface font-roboto">
          <DialogHeader>
            <DialogTitle>Confirm Option Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove &quot;{deleteConfirmItem?.name}&quot; (
              <span className="font-mono text-xs">{deleteConfirmItem?.code}</span>)?
            </DialogDescription>
          </DialogHeader>
          <div className="p-3 rounded-control bg-warningBg text-warningText text-xs font-normal">
            This option will be deleted from the database. Existing records referencing this identifier will remain intact.
          </div>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteConfirmItem(null)}
            >
              Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={deleteOptionMutation.isPending}
              onClick={() => void handleDeleteItem()}
              className="text-danger hover:bg-danger/10 border-danger/30 flex items-center gap-1.5"
            >
              {deleteOptionMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Delete Option
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Reset Defaults Dialog */}
      <Dialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <DialogContent className="max-w-md bg-surface font-roboto">
          <DialogHeader>
            <DialogTitle>Reset Master Data to Defaults?</DialogTitle>
            <DialogDescription>
              This will restore all 62 canonical system options across 8 categories via the platform API.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setResetConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={resetDefaultsMutation.isPending}
              onClick={() => void handleResetDefaults()}
              className="bg-primary text-white flex items-center gap-1.5"
            >
              {resetDefaultsMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Reset to Defaults
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default MasterDataPage
