import { seedData } from '../../data/dummy'
import { getBestQuote, getSupplierQuotes } from '../../utils/pricing'

const product = seedData.products.find((item) => item.id === 'p1')
if (!product) throw new Error('Produk simulasi p1 tidak ditemukan')

const supplierRefs = seedData.suppliers.map(({ id, name }) => ({ id, name }))
const participantQuantities = new Map([
  ['biz-1', 100],
  ['biz-2', 150],
  ['biz-3', 250],
])
const approvedBusinessIds = new Set(['biz-1', 'biz-2'])

const baseParticipants = Array.from(participantQuantities, ([businessId, quantity]) => {
  const business = seedData.businesses.find((item) => item.id === businessId)
  const ownBest = getBestQuote(
    getSupplierQuotes(seedData.supplierPrices, product.id, supplierRefs, quantity),
  )
  return {
    id: businessId,
    name: business?.name ?? businessId,
    quantity,
    ownUnitPrice: ownBest?.unitPrice ?? 0,
    ownTotal: ownBest?.total ?? 0,
    approved: approvedBusinessIds.has(businessId),
  }
})

const totalQuantity = baseParticipants.reduce((sum, item) => sum + item.quantity, 0)
const quotes = getSupplierQuotes(seedData.supplierPrices, product.id, supplierRefs, totalQuantity)
const bestQuote = getBestQuote(quotes)
const unitPrice = bestQuote?.unitPrice ?? 0
const totalAmount = bestQuote?.total ?? 0
const ownTotal = baseParticipants.reduce((sum, item) => sum + item.ownTotal, 0)
const savings = ownTotal - totalAmount
const participants = baseParticipants.map((item) => ({
  ...item,
  share: item.quantity * unitPrice,
}))

const smallQuantity = 100
const smallQuote = getBestQuote(
  getSupplierQuotes(seedData.supplierPrices, product.id, supplierRefs, smallQuantity),
)

export const scenario = {
  product,
  draftNumber: 'GO-2026-003',
  participants,
  participantCount: participants.length,
  approvedCount: participants.filter((item) => item.approved).length,
  totalQuantity,
  quotes,
  bestQuote,
  unitPrice,
  totalAmount,
  ownTotal,
  savings,
  smallQuantity,
  smallUnitPrice: smallQuote?.unitPrice ?? 0,
}
