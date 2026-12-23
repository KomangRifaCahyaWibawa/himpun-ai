import assert from 'node:assert/strict'
import test from 'node:test'
import {
  compareGroupVsIndividual,
  evaluateSpecifications,
  type PriceTierInput,
} from '../src/services/pricingService.js'
import { isTransientGeminiError, mapGeminiError } from '../src/utils/aiErrors.js'
import { AppError } from '../src/utils/errors.js'

const seedTiers: PriceTierInput[] = [
  { supplierId: 's1', supplierName: 'CV Kemasan Nusantara', minQuantity: 100, maxQuantity: 199, unitPrice: 1000 },
  { supplierId: 's1', supplierName: 'CV Kemasan Nusantara', minQuantity: 200, maxQuantity: 399, unitPrice: 900 },
  { supplierId: 's1', supplierName: 'CV Kemasan Nusantara', minQuantity: 400, maxQuantity: 599, unitPrice: 800 },
  { supplierId: 's2', supplierName: 'Supplier Dua', minQuantity: 100, maxQuantity: 199, unitPrice: 1050 },
  { supplierId: 's2', supplierName: 'Supplier Dua', minQuantity: 200, maxQuantity: 399, unitPrice: 950 },
  { supplierId: 's2', supplierName: 'Supplier Dua', minQuantity: 400, maxQuantity: 599, unitPrice: 820 },
]

test('compareGroupVsIndividual computes the 500-pc seed scenario savings', () => {
  const result = compareGroupVsIndividual(
    [
      { businessId: 'b1', quantity: 100 },
      { businessId: 'b2', quantity: 150 },
      { businessId: 'b3', quantity: 250 },
    ],
    seedTiers,
    400_000,
    'pcs',
  )

  assert.equal(result.individualTotal, 475_000)
  assert.equal(result.groupTotal, 400_000)
  assert.equal(result.savings, 75_000)
  assert.deepEqual(
    result.participants.map((p) => [p.businessId, p.status, p.unitPrice, p.total]),
    [
      ['b1', 'available', 1000, 100_000],
      ['b2', 'available', 1000, 150_000],
      ['b3', 'available', 900, 225_000],
    ],
  )
  assert.match(result.note, /75\.000/)
})

test('compareGroupVsIndividual withholds savings when an individual tier is missing', () => {
  const belowMin = compareGroupVsIndividual(
    [
      { businessId: 'b1', quantity: 50 },
      { businessId: 'b2', quantity: 100 },
    ],
    seedTiers,
    90_000,
    'pcs',
  )
  assert.equal(belowMin.individualTotal, null)
  assert.equal(belowMin.savings, null)
  assert.equal(belowMin.participants[0].status, 'below_minimum')
  assert.equal(belowMin.participants[0].total, null)
  assert.match(belowMin.note, /belum lengkap/i)

  const noPrices = compareGroupVsIndividual(
    [{ businessId: 'b1', quantity: 100 }],
    [],
    80_000,
    'pcs',
  )
  assert.equal(noPrices.individualTotal, null)
  assert.equal(noPrices.savings, null)
  assert.equal(noPrices.participants[0].status, 'unavailable')
})

test('evaluateSpecifications separates compatible, mismatched, and incomplete specs', () => {
  const product = {
    category: 'Gelas Plastik',
    size: '16 oz',
    material: 'PET',
    unit: 'pcs',
  }

  const compatible = evaluateSpecifications(
    { category: ' gelas plastik ', size: '16 OZ', material: 'pet', unit: 'pcs' },
    product,
  )
  assert.equal(compatible.status, 'compatible')
  assert.deepEqual(compatible.mismatches, [])
  assert.deepEqual(compatible.unknownFields, [])

  const mismatch = evaluateSpecifications({ ...product, material: 'PP' }, product)
  assert.equal(mismatch.status, 'incompatible')
  assert.deepEqual(mismatch.mismatches, ['material'])

  const missing = evaluateSpecifications({ ...product, size: '' }, product)
  assert.equal(missing.status, 'uncertain')
  assert.deepEqual(missing.unknownFields, ['size'])
  assert.deepEqual(missing.mismatches, [])

  const unknownSnapshot = evaluateSpecifications({}, product)
  assert.equal(unknownSnapshot.status, 'uncertain')
  assert.equal(unknownSnapshot.unknownFields.length, 4)
})

test('mapGeminiError maps provider failures and never leaks error details', () => {
  const secret = 'AIza-secret-key-should-not-leak'
  const cases: Array<{ error: unknown; status: number; code: string }> = [
    {
      error: Object.assign(new Error(`quota exceeded for ${secret}`), { status: 429 }),
      status: 429,
      code: 'GEMINI_RATE_LIMIT',
    },
    {
      error: Object.assign(new Error('model not found'), { status: 404 }),
      status: 502,
      code: 'GEMINI_MODEL_UNAVAILABLE',
    },
    {
      error: Object.assign(new Error(`API key ${secret} not valid`), { status: 401 }),
      status: 503,
      code: 'GEMINI_API_KEY_MISSING',
    },
    {
      error: Object.assign(new Error('request aborted'), { name: 'AbortError' }),
      status: 504,
      code: 'GEMINI_TIMEOUT',
    },
    {
      error: new Error(`unexpected failure with ${secret}`),
      status: 502,
      code: 'GEMINI_REQUEST_FAILED',
    },
  ]

  for (const item of cases) {
    const mapped = mapGeminiError(item.error)
    assert.ok(mapped instanceof AppError)
    assert.equal(mapped.status, item.status)
    assert.equal(mapped.code, item.code)
    const serialized = `${mapped.message} ${JSON.stringify(mapped.details)}`
    assert.ok(!serialized.includes(secret))
  }

  const existing = new AppError(422, 'VALIDATION_ERROR', 'Pesan asli')
  assert.equal(mapGeminiError(existing), existing)
})

test('isTransientGeminiError retries only transient provider failures', () => {
  assert.equal(isTransientGeminiError(Object.assign(new Error('gateway'), { status: 503 })), true)
  assert.equal(isTransientGeminiError(Object.assign(new Error('deadline'), { status: 504 })), true)
  assert.equal(isTransientGeminiError(Object.assign(new Error('slow'), { name: 'TimeoutError' })), true)
  assert.equal(isTransientGeminiError(Object.assign(new Error('quota'), { status: 429 })), false)
  assert.equal(isTransientGeminiError(Object.assign(new Error('bad request'), { status: 400 })), false)
  assert.equal(isTransientGeminiError(new AppError(504, 'AGENT_TIMEOUT', 'deadline total')), false)
  assert.equal(isTransientGeminiError(null), false)
})
