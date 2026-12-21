import assert from 'node:assert/strict'
import { seedData } from '../src/data/dummy.ts'
import {
  buildOrderItems,
  getBestQuote,
  getStartingPrice,
  getSupplierQuotes,
  matchesProductSpec,
} from '../src/utils/pricing.ts'

const product = seedData.products.find((item) => item.id === 'p1')
const needP3 = seedData.needs.find((item) => item.id === 'need-4')
assert.ok(product, 'produk p1 harus ada di seed')
assert.ok(needP3, 'kebutuhan need-4 harus ada di seed')

const suppliers = seedData.suppliers.map(({ id, name }) => ({ id, name }))

// Skenario PRD: 100 + 150 + 250 = 500 unit -> tier 400-599 @ Rp800 -> Rp400.000.
const quotes500 = getSupplierQuotes(seedData.supplierPrices, 'p1', suppliers, 500)
const best500 = getBestQuote(quotes500)

assert.ok(best500, 'harus ada supplier termurah untuk 500 unit')
assert.equal(best500.supplierName, 'CV Kemasan Nusantara')
assert.equal(best500.unitPrice, 800)
assert.equal(best500.total, 400_000)

assert.deepEqual(
  quotes500.map((quote) => [quote.supplierId, quote.unitPrice, quote.total]),
  [
    ['sup-1', 800, 400_000],
    ['sup-2', 820, 410_000],
    ['sup-3', 850, 425_000],
  ],
)

const items = buildOrderItems(
  [
    { businessId: 'biz-1', quantity: 100 },
    { businessId: 'biz-2', quantity: 150 },
    { businessId: 'biz-3', quantity: 250 },
  ],
  'p1',
  800,
)
assert.deepEqual(
  items.map((item) => item.subtotal),
  [80_000, 120_000, 200_000],
)
assert.equal(
  items.reduce((sum, item) => sum + item.subtotal, 0),
  best500.total,
)

// Batas tier: 399 unit belum masuk tier Rp800, 400 unit sudah.
const quotes399 = getSupplierQuotes(seedData.supplierPrices, 'p1', suppliers, 399)
const quotes400 = getSupplierQuotes(seedData.supplierPrices, 'p1', suppliers, 400)
assert.equal(getBestQuote(quotes399)?.unitPrice, 900)
assert.equal(getBestQuote(quotes399)?.supplierId, 'sup-1')
assert.equal(getBestQuote(quotes400)?.unitPrice, 800)

// Di bawah minimum: tidak ada supplier yang memberi harga, catatan jelas.
const quotes50 = getSupplierQuotes(seedData.supplierPrices, 'p1', suppliers, 50)
assert.equal(getBestQuote(quotes50), undefined)
assert.equal(quotes50[0]?.unitPrice, null)
assert.equal(quotes50[0]?.note, 'Minimum 100 unit')
assert.equal(quotes50[2]?.note, 'Minimum 200 unit')

// Batas atas tier: 599 unit masih tier Rp800; 600 unit tidak punya harga.
const quotes599 = getSupplierQuotes(seedData.supplierPrices, 'p1', suppliers, 599)
assert.equal(getBestQuote(quotes599)?.unitPrice, 800)
assert.equal(getBestQuote(quotes599)?.total, 479_200)

// Di atas tier tertinggi (599): tidak ada harga; arahkan ke supplier, draft tidak dibuat.
const quotes600 = getSupplierQuotes(seedData.supplierPrices, 'p1', suppliers, 600)
assert.equal(getBestQuote(quotes600), undefined)
assert.ok(quotes600.every((quote) => quote.unitPrice === null))
assert.ok(quotes600.every((quote) => quote.note === 'Hubungi supplier'))

// Untuk tutup gelas 500 unit: sup-1 Rp300 adalah yang termurah.
const quotesLid = getSupplierQuotes(seedData.supplierPrices, 'p3', suppliers, 500)
assert.equal(getBestQuote(quotesLid)?.supplierId, 'sup-1')
assert.equal(getBestQuote(quotesLid)?.unitPrice, 300)
assert.equal(getBestQuote(quotesLid)?.total, 150_000)

// Harga mulai katalog diambil dari tier termurah produk tersebut.
assert.equal(getStartingPrice(seedData.supplierPrices, 'p1'), 800)
assert.equal(getStartingPrice(seedData.supplierPrices, 'p3'), 300)
assert.equal(getStartingPrice(seedData.supplierPrices, 'tidak-ada'), null)

// Pencocokan spesifikasi: ukuran/bahan berbeda tidak boleh tercampur.
const productP2 = seedData.products.find((item) => item.id === 'p2')
assert.ok(productP2, 'produk p2 harus ada di seed')
const needP1 = seedData.needs.find((item) => item.id === 'need-1')
assert.ok(needP1, 'kebutuhan need-1 harus ada di seed')
assert.equal(matchesProductSpec(needP1, product), true)
assert.equal(matchesProductSpec(needP1, productP2), false)
assert.equal(matchesProductSpec(needP3, product), false)

console.log('pricing.check: semua asersi lulus')
