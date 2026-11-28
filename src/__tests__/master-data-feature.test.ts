import { describe, it } from 'node:test'
import assert from 'node:assert'
import {
  masterDataCategorySchema,
  subPanelTargetSchema,
  masterDataItemSchema,
  masterDataCategoryMetaSchema,
  masterDataListResponseSchema,
  masterCategoriesResponseSchema,
  createMasterDataInputSchema,
  resetMasterDataResponseSchema,
  masterDataFormSchema,
  masterDataKeys,
  getMasterData,
  getMasterCategories,
} from '../features/master-data'

describe('Master Data Feature & Production API Layer', () => {
  describe('Zod Schema Validation', () => {
    it('validates all 8 canonical master data categories', () => {
      const canonicalCategories = [
        'amenities',
        'workout_types',
        'plan_durations',
        'localities',
        'trainer_certs',
        'refund_reasons',
        'support_categories',
        'kyc_documents',
      ]

      for (const cat of canonicalCategories) {
        const parsed = masterDataCategorySchema.safeParse(cat)
        assert.strictEqual(parsed.success, true, `Category "${cat}" should be valid`)
      }

      const invalid = masterDataCategorySchema.safeParse('invalid_category')
      assert.strictEqual(invalid.success, false)
    })

    it('validates sub-panel target enum values', () => {
      const validTargets = ['mobile', 'partner', 'admin', 'web']
      for (const target of validTargets) {
        assert.strictEqual(subPanelTargetSchema.safeParse(target).success, true)
      }
      assert.strictEqual(subPanelTargetSchema.safeParse('desktop').success, false)
    })

    it('validates complete master data item schemas with defaults', () => {
      const rawItem = {
        id: 'md-am-1',
        category: 'amenities',
        name: 'Air conditioned',
        code: 'air_conditioned',
        description: 'Climate controlled workout arena',
        sortOrder: 1,
        isActive: true,
      }

      const parsed = masterDataItemSchema.safeParse(rawItem)
      assert.strictEqual(parsed.success, true)
      if (parsed.success) {
        assert.strictEqual(parsed.data.id, 'md-am-1')
        assert.deepStrictEqual(parsed.data.targetPanels, ['mobile', 'partner', 'admin', 'web'])
        assert.strictEqual(parsed.data.isSystem, false)
        assert.strictEqual(typeof parsed.data.createdAt, 'string')
      }
    })

    it('validates master category metadata response from GET /api/v1/master-data/categories', () => {
      const rawCategoriesResponse = {
        success: true,
        count: 8,
        data: [
          {
            key: 'amenities',
            label: 'Amenities & Facilities',
            description: 'Physical equipment and floor amenities',
            singularLabel: 'Amenity',
            totalCount: 13,
            activeCount: 13,
          },
          {
            key: 'workout_types',
            label: 'Workout Types',
            description: 'Fitness styles',
            singularLabel: 'Workout Type',
            totalCount: 8,
            activeCount: 8,
          },
        ],
      }

      const parsed = masterCategoriesResponseSchema.safeParse(rawCategoriesResponse)
      assert.strictEqual(parsed.success, true)
      if (parsed.success) {
        assert.strictEqual(parsed.data.count, 8)
        assert.strictEqual(parsed.data.data.length, 2)
        assert.strictEqual(parsed.data.data[0].singularLabel, 'Amenity')
      }
    })

    it('validates master data list response structure from GET /api/v1/master-data', () => {
      const rawListResponse = {
        success: true,
        count: 1,
        data: [
          {
            id: 'md-wo-1',
            category: 'workout_types',
            name: 'Strength Training',
            code: 'strength_training',
            description: 'Hypertrophy and free weights',
            targetPanels: ['mobile', 'partner', 'admin', 'web'],
            sortOrder: 1,
            isActive: true,
            isSystem: true,
            createdAt: '2026-10-01T00:00:00.000Z',
            updatedAt: '2026-10-01T00:00:00.000Z',
          },
        ],
      }

      const parsed = masterDataListResponseSchema.safeParse(rawListResponse)
      assert.strictEqual(parsed.success, true)
      if (parsed.success) {
        assert.strictEqual(parsed.data.count, 1)
        assert.strictEqual(parsed.data.data[0].name, 'Strength Training')
      }
    })

    it('validates creation payload for POST /api/v1/master-data (both with code and without code)', () => {
      const validPayloadWithCode = {
        category: 'amenities',
        name: 'Hydrotherapy Spa',
        code: 'hydrotherapy_spa',
        description: 'Heated hydro-massage pools',
      }
      const parsedWithCode = createMasterDataInputSchema.safeParse(validPayloadWithCode)
      assert.strictEqual(parsedWithCode.success, true)

      // When code is omitted, backend auto-generates it from name
      const validPayloadWithoutCode = {
        category: 'amenities',
        name: 'Hydrotherapy Spa',
        description: 'Heated hydro-massage recovery jet pools.',
      }
      const parsedWithoutCode = createMasterDataInputSchema.safeParse(validPayloadWithoutCode)
      assert.strictEqual(parsedWithoutCode.success, true)

      const invalidPayload = {
        category: 'unknown_cat',
        name: '',
      }
      const invalidParsed = createMasterDataInputSchema.safeParse(invalidPayload)
      assert.strictEqual(invalidParsed.success, false)
    })

    it('validates reset defaults response from POST /api/v1/master-data/reset', () => {
      const resetRes = {
        success: true,
        count: 62,
        message: 'Master data successfully restored to system canonical defaults',
      }

      const parsed = resetMasterDataResponseSchema.safeParse(resetRes)
      assert.strictEqual(parsed.success, true)
      if (parsed.success) {
        assert.strictEqual(parsed.data.count, 62)
      }
    })

    describe('React Hook Form Validation Rules (min, max, regex)', () => {
      it('validates form input matching the exact API payload (category, name, description)', () => {
        const apiPayloadForm = {
          category: 'amenities',
          name: 'Hydrotherapy Spa',
          description: 'Heated hydro-massage recovery jet pools.',
          isActive: true,
          sortOrder: 1,
        }
        const parsed = masterDataFormSchema.safeParse(apiPayloadForm)
        assert.strictEqual(parsed.success, true)
        if (parsed.success) {
          assert.strictEqual(parsed.data.name, 'Hydrotherapy Spa')
          assert.strictEqual(parsed.data.description, 'Heated hydro-massage recovery jet pools.')
          assert.strictEqual(parsed.data.code, undefined)
        }
      })

      it('validates a correct form input with optional code (both omitted and specified)', () => {
        const validFormWithCode = {
          category: 'amenities',
          name: 'Hydrotherapy Spa & Sauna',
          code: 'hydrotherapy_spa_sauna',
          description: 'Heated hydro-massage recovery jet pools and cedar dry sauna.',
          isActive: true,
          sortOrder: 1,
        }
        const parsedWithCode = masterDataFormSchema.safeParse(validFormWithCode)
        assert.strictEqual(parsedWithCode.success, true)

        const validFormWithoutCode = {
          category: 'amenities',
          name: 'Hydrotherapy Spa & Sauna',
          code: '',
          description: 'Heated hydro-massage recovery jet pools and cedar dry sauna.',
          isActive: true,
          sortOrder: 1,
        }
        const parsedWithoutCode = masterDataFormSchema.safeParse(validFormWithoutCode)
        assert.strictEqual(parsedWithoutCode.success, true)
      })

      it('enforces min length constraints (min 2 chars for name, 2-50 for non-empty code)', () => {
        const shortName = {
          category: 'amenities',
          name: 'A',
          code: 'valid_code',
          isActive: true,
          sortOrder: 1,
        }
        const parsedName = masterDataFormSchema.safeParse(shortName)
        assert.strictEqual(parsedName.success, false)
        if (!parsedName.success) {
          const nameError = parsedName.error.issues.find((i) => i.path[0] === 'name')
          assert.ok(nameError?.message.includes('at least 2 characters'))
        }

        const shortCode = {
          category: 'amenities',
          name: 'Valid Name',
          code: 'c',
          isActive: true,
          sortOrder: 1,
        }
        const parsedCode = masterDataFormSchema.safeParse(shortCode)
        assert.strictEqual(parsedCode.success, false)
        if (!parsedCode.success) {
          const codeError = parsedCode.error.issues.find((i) => i.path[0] === 'code')
          assert.ok(codeError?.message.includes('2-50 characters'))
        }
      })

      it('enforces max length constraints (max 60 for name, 50 for code, 300 for desc)', () => {
        const longName = {
          category: 'amenities',
          name: 'A'.repeat(61),
          code: 'valid_code',
          isActive: true,
          sortOrder: 1,
        }
        const parsedName = masterDataFormSchema.safeParse(longName)
        assert.strictEqual(parsedName.success, false)
        if (!parsedName.success) {
          const nameError = parsedName.error.issues.find((i) => i.path[0] === 'name')
          assert.ok(nameError?.message.includes('cannot exceed 60 characters'))
        }

        const longCode = {
          category: 'amenities',
          name: 'Valid Name',
          code: 'a'.repeat(51),
          isActive: true,
          sortOrder: 1,
        }
        const parsedCode = masterDataFormSchema.safeParse(longCode)
        assert.strictEqual(parsedCode.success, false)
        if (!parsedCode.success) {
          const codeError = parsedCode.error.issues.find((i) => i.path[0] === 'code')
          assert.ok(codeError?.message.includes('cannot exceed 50 characters'))
        }

        const longDesc = {
          category: 'amenities',
          name: 'Valid Name',
          code: 'valid_code',
          description: 'A'.repeat(301),
          isActive: true,
          sortOrder: 1,
        }
        const parsedDesc = masterDataFormSchema.safeParse(longDesc)
        assert.strictEqual(parsedDesc.success, false)
        if (!parsedDesc.success) {
          const descError = parsedDesc.error.issues.find((i) => i.path[0] === 'description')
          assert.ok(descError?.message.includes('cannot exceed 300 characters'))
        }
      })

      it('enforces regex constraints on name and code (snake_case for code)', () => {
        const badName = {
          category: 'amenities',
          name: '@Invalid Leading Symbol',
          code: 'valid_code',
          isActive: true,
          sortOrder: 1,
        }
        const parsedName = masterDataFormSchema.safeParse(badName)
        assert.strictEqual(parsedName.success, false)
        if (!parsedName.success) {
          const nameError = parsedName.error.issues.find((i) => i.path[0] === 'name')
          assert.ok(nameError?.message.includes('start with a letter/number'))
        }

        const invalidCodes = [
          'UPPERCASE_CODE',
          'kebab-case-code',
          '_leading_underscore',
          'trailing_underscore_',
          'code with spaces',
          'code#symbol',
        ]

        for (const badCode of invalidCodes) {
          const parsed = masterDataFormSchema.safeParse({
            category: 'amenities',
            name: 'Valid Name',
            code: badCode,
            isActive: true,
            sortOrder: 1,
          })
          assert.strictEqual(parsed.success, false, `Code "${badCode}" should fail regex`)
          if (!parsed.success) {
            const codeError = parsed.error.issues.find((i) => i.path[0] === 'code')
            assert.ok(codeError?.message.includes('lowercase snake_case'))
          }
        }

        const validCodes = ['air_conditioned', 'dur_1_day', 'cert_cpr_aed', 'loc_model_town', 'gym123']
        for (const goodCode of validCodes) {
          const parsed = masterDataFormSchema.safeParse({
            category: 'amenities',
            name: 'Valid Name',
            code: goodCode,
            isActive: true,
            sortOrder: 1,
          })
          assert.strictEqual(parsed.success, true, `Code "${goodCode}" should pass regex`)
        }
      })
    })
  })

  describe('Query Key Factory', () => {
    it('produces deterministic and hierarchical master data query keys', () => {
      assert.deepStrictEqual(masterDataKeys.all, ['master-data'])
      assert.deepStrictEqual(masterDataKeys.lists(), ['master-data', 'list'])
      assert.deepStrictEqual(masterDataKeys.categories(), ['master-data', 'categories'])
      assert.deepStrictEqual(masterDataKeys.detail('md-123'), ['master-data', 'detail', 'md-123'])

      const filteredKey = masterDataKeys.list({ category: 'amenities', search: 'pool' })
      assert.deepStrictEqual(filteredKey, [
        'master-data',
        'list',
        { category: 'amenities', search: 'pool' },
      ])
    })
  })

  describe('Live Production Master Data API Integration', () => {
    it('fetches taxonomy metadata for all 8 categories via GET /api/v1/master-data/categories', async () => {
      const res = await getMasterCategories()
      assert.strictEqual(res.success, true)
      assert.strictEqual(res.count, 8)
      assert.strictEqual(res.data.length, 8)

      const keys = res.data.map((c) => c.key)
      assert.ok(keys.includes('amenities'))
      assert.ok(keys.includes('workout_types'))
      assert.ok(keys.includes('plan_durations'))
      assert.ok(keys.includes('localities'))
      assert.ok(keys.includes('trainer_certs'))
      assert.ok(keys.includes('refund_reasons'))
      assert.ok(keys.includes('support_categories'))
      assert.ok(keys.includes('kyc_documents'))

      const amenitiesMeta = res.data.find((c) => c.key === 'amenities')
      assert.strictEqual(amenitiesMeta?.totalCount, 13)
    })

    it('fetches filtered master data by category via GET /api/v1/master-data?category=amenities', async () => {
      const res = await getMasterData({ category: 'amenities' })
      assert.strictEqual(res.success, true)
      assert.strictEqual(res.count, 13)
      assert.strictEqual(res.data.length, 13)

      for (const item of res.data) {
        assert.strictEqual(item.category, 'amenities')
      }
    })

    it('fetches filtered master data by search query via GET /api/v1/master-data?search=sauna', async () => {
      const res = await getMasterData({ search: 'sauna' })
      assert.strictEqual(res.success, true)
      assert.ok(res.count >= 1)
      const found = res.data.some((item) => item.code.includes('sauna') || item.name.toLowerCase().includes('sauna'))
      assert.ok(found, 'Should find item with sauna in name or code')
    })
  })
})
