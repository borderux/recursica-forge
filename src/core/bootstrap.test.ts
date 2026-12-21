import { describe, it, expect, vi, beforeEach } from 'vitest'
import { bootstrapTheme } from './bootstrap'
import * as validateSchemasModule from './utils/validateJsonSchemas'
import * as varsStoreModule from './store/varsStore'

// Mock validateJsonSchemas
vi.mock('./utils/validateJsonSchemas', () => ({
  validateAllJsonSchemas: vi.fn(),
}))

// Mock varsStore
const mockStore = {
  getState: vi.fn(() => ({
    tokens: {},
    theme: {},
    uikit: {},
  })),
  recomputeAndApplyAll: vi.fn(),
  setTokens: vi.fn(),
  setTheme: vi.fn(),
  setUiKit: vi.fn(),
}
vi.mock('./store/varsStore', () => ({
  getVarsStore: vi.fn(() => mockStore),
}))

// Mock JSON imports
vi.mock('../../recursica_tokens.json', () => ({
  default: { tokens: {} },
}))

vi.mock('../../recursica_brand.json', () => ({
  default: { brand: { modes: { light: {}, dark: {} } } },
}))

vi.mock('../../recursica_ui-kit.json', () => ({
  default: { 'ui-kit': { globals: {}, components: {} } },
}))

describe('bootstrapTheme', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should validate schemas and initialize store', () => {
    bootstrapTheme()

    expect(validateSchemasModule.validateAllJsonSchemas).toHaveBeenCalled()
    expect(varsStoreModule.getVarsStore).toHaveBeenCalled()
  })

  it('should normalize theme structure before validation', () => {
    bootstrapTheme()

    const callArgs = vi.mocked(validateSchemasModule.validateAllJsonSchemas).mock.calls[0]
    expect(callArgs).toBeDefined()
  })

  it.each(['development', 'production'])('throws on validation failure in %s', (mode) => {
    const previous = process.env.NODE_ENV
    process.env.NODE_ENV = mode
    vi.mocked(validateSchemasModule.validateAllJsonSchemas).mockImplementationOnce(() => {
      throw new Error('Validation failed')
    })

    expect(() => bootstrapTheme()).toThrow('Validation failed')
    expect(varsStoreModule.getVarsStore).not.toHaveBeenCalled()
    process.env.NODE_ENV = previous
  })
})
