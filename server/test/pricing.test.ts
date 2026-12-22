import assert from 'node:assert/strict'
import test from 'node:test'
import {
  aggregateParticipants,
  calculateOrderPricing,
  specificationsMatch,
  type PriceTierInput,
} from '../src/services/pricingService.js'
import { AppError } from '../src/utils/errors.js'

const tiers: PriceTierInput[] = [
  { supplierId: 's1', supplierName: 'Supplier Satu', minQuantity: 100, maxQuantity: 199, unitPrice: 1000 },
  { supplierId: 's1', supplierName: 'Supplier Satu', minQuantity: 200, maxQuantity: 399, unitPrice: 900 },
  { supplierId: 's1', supplierName: 'Supplier Satu', minQuantity: 400, maxQuantity: 599, unitPrice: 800 },
  { supplierId: 's2', supplierName: 'Supplier Dua', minQuantity: 400, maxQuantity: 599, unitPrice: 850 },
]

test('aggregateParticipants merges, sorts, and validates quantities', () => {
  assert.deepEqual(
    aggregateParticipants([
      { businessId: 'b', quantity: 150 },
      { businessId: 'a', quantity: 100 },
      { businessId: 'a', quantity: 50 },
    ]),
    [
      { businessId: 'a', quantity: 150 },
      { businessId: 'b', quantity: 150 },
    ],
  )

  assert.throws(
    () => aggregateParticipants([{ businessId: 'a', quantity: 0 }]),
    (error: unknown) =>
      error instanceof AppError && error.code === 'INVALID_PARTICIPANT_QUANTITY',
  )
  assert.throws(
    () => aggregateParticipants([{ businessId: 'a', quantity: 1.5 }]),
    (error: unknown) =>
      error instanceof AppError && error.code === 'INVALID_PARTICIPANT_QUANTITY',
  )
  assert.throws(
    () => aggregateParticipants([]),
    (error: unknown) => error instanceof AppError && error.code === 'NO_PARTICIPANTS',
  )
})

test('selects lowest stored tier and allocates exact integer subtotals', () => {
  const result = calculateOrderPricing(
    [
      { businessId: 'b1', quantity: 100 },
      { businessId: 'b2', quantity: 150 },
      { businessId: 'b3', quantity: 250 },
    ],
    tiers,
    'pcs',
  )

  assert.equal(result.supplierId, 's1')
  assert.equal(result.unitPrice, 800)
  assert.equal(result.totalQuantity, 500)
  assert.equal(result.totalAmount, 400000)
  assert.deepEqual(result.items, [
    { businessId: 'b1', quantity: 100, unitPrice: 800, subtotal: 80000 },
    { businessId: 'b2', quantity: 150, unitPrice: 800, subtotal: 120000 },
    { businessId: 'b3', quantity: 250, unitPrice: 800, subtotal: 200000 },
  ])
  assert.equal(
    result.items.reduce((sum, item) => sum + item.subtotal, 0),
    result.totalAmount,
  )
  assert.match(result.recommendation, /Supplier Satu/)
})

test('tie-breaks equal prices by lowest min quantity then supplier id', () => {
  const result = calculateOrderPricing(
    [{ businessId: 'b1', quantity: 250 }],
    [
      { supplierId: 's-a', minQuantity: 200, maxQuantity: 399, unitPrice: 900 },
      { supplierId: 's-b', minQuantity: 100, maxQuantity: 399, unitPrice: 900 },
    ],
  )
  assert.equal(result.supplierId, 's-b')

  const byId = calculateOrderPricing(
    [{ businessId: 'b1', quantity: 250 }],
    [
      { supplierId: 's-z', minQuantity: 100, maxQuantity: 399, unitPrice: 900 },
      { supplierId: 's-a', minQuantity: 100, maxQuantity: 399, unitPrice: 900 },
    ],
  )
  assert.equal(byId.supplierId, 's-a')
})

test('rejects below minimum with deficit and never fabricates a tier', () => {
  assert.throws(
    () => calculateOrderPricing([{ businessId: 'b1', quantity: 60 }], tiers, 'pcs'),
    (error: unknown) => {
      assert.ok(error instanceof AppError)
      assert.equal(error.status, 422)
      assert.equal(error.code, 'MINIMUM_QUANTITY_NOT_MET')
      assert.deepEqual(error.details, { minQuantity: 100, deficit: 40 })
      return true
    },
  )
})

test('above 599 units returns Hubungi supplier without pricing', () => {
  assert.throws(
    () => calculateOrderPricing([{ businessId: 'b1', quantity: 600 }], tiers, 'pcs'),
    (error: unknown) => {
      assert.ok(error instanceof AppError)
      assert.equal(error.status, 422)
      assert.equal(error.code, 'SUPPLIER_CONTACT_REQUIRED')
      assert.match(error.message, /Hubungi supplier/)
      assert.deepEqual(error.details, { maxQuantity: 599, action: 'contact_supplier' })
      return true
    },
  )
})

test('gaps and missing tiers fail with PRICE_UNAVAILABLE', () => {
  assert.throws(
    () =>
      calculateOrderPricing(
        [{ businessId: 'b1', quantity: 250 }],
        [
          { supplierId: 's1', minQuantity: 100, maxQuantity: 199, unitPrice: 1000 },
          { supplierId: 's1', minQuantity: 300, maxQuantity: 399, unitPrice: 900 },
        ],
      ),
    (error: unknown) =>
      error instanceof AppError && error.code === 'PRICE_UNAVAILABLE',
  )
  assert.throws(
    () => calculateOrderPricing([{ businessId: 'b1', quantity: 100 }], []),
    (error: unknown) =>
      error instanceof AppError && error.code === 'PRICE_UNAVAILABLE',
  )
})

test('rejects unsafe totals and ignores invalid tier rows', () => {
  assert.throws(
    () =>
      calculateOrderPricing(
        [{ businessId: 'b1', quantity: 1000000 }],
        [
          { supplierId: 's1', minQuantity: 100, maxQuantity: 2000000, unitPrice: 1000000 },
        ],
      ),
    (error: unknown) =>
      error instanceof AppError && error.code === 'ORDER_TOTAL_TOO_LARGE',
  )

  const result = calculateOrderPricing(
    [{ businessId: 'b1', quantity: 100 }],
    [
      { supplierId: 'bad', minQuantity: 100, maxQuantity: 199, unitPrice: -1 },
      { supplierId: 'good', minQuantity: 100, maxQuantity: 199, unitPrice: 1200 },
    ],
  )
  assert.equal(result.supplierId, 'good')
})

test('specificationsMatch compares trimmed case-insensitive fields', () => {
  const product = {
    category: 'Gelas Plastik',
    size: '16 oz',
    material: 'PET',
    unit: 'pcs',
  }
  assert.equal(
    specificationsMatch(
      {
        category: ' gelas  plastik ',
        size: '16 OZ',
        material: 'pet',
        unit: 'PCS',
      },
      product,
    ),
    true,
  )
  assert.equal(
    specificationsMatch({ ...product, material: 'PP' }, product),
    false,
  )
  assert.equal(
    specificationsMatch({ ...product, size: null }, { ...product, size: null }),
    true,
  )
  assert.equal(
    specificationsMatch({ ...product, size: null }, product),
    false,
  )
})
