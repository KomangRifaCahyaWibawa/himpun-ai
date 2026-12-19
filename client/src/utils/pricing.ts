import type {
  GroupOrderItem,
  Product,
  PurchaseNeed,
  SupplierPrice,
  SupplierQuote,
} from '../types/index.ts'

export interface SupplierRef {
  id: string
  name: string
}

export interface ParticipantQuantity {
  businessId: string
  quantity: number
}

export function getSupplierQuotes(
  prices: SupplierPrice[],
  productId: string,
  suppliers: SupplierRef[],
  quantity: number,
): SupplierQuote[] {
  return suppliers.map((supplier) => {
    const supplierPrices = prices.filter(
      (price) => price.supplierId === supplier.id && price.productId === productId,
    )
    const tier = supplierPrices.find(
      (price) =>
        quantity >= price.minQuantity && quantity <= price.maxQuantity,
    )

    if (tier) {
      return {
        supplierId: supplier.id,
        supplierName: supplier.name,
        unitPrice: tier.unitPrice,
        total: tier.unitPrice * quantity,
        minQuantity: tier.minQuantity,
        maxQuantity: tier.maxQuantity,
        note: `Tier ${tier.minQuantity}–${tier.maxQuantity} unit`,
      }
    }

    const minQuantity = supplierPrices.length
      ? Math.min(...supplierPrices.map((price) => price.minQuantity))
      : null
    const maxQuantity = supplierPrices.length
      ? Math.max(...supplierPrices.map((price) => price.maxQuantity))
      : null

    let note = 'Harga belum tersedia'
    if (!supplierPrices.length) {
      note = 'Belum ada data harga'
    } else if (minQuantity !== null && quantity < minQuantity) {
      note = `Minimum ${minQuantity} unit`
    } else if (maxQuantity !== null && quantity > maxQuantity) {
      note = `Maksimum tier ${maxQuantity} unit`
    }

    return {
      supplierId: supplier.id,
      supplierName: supplier.name,
      unitPrice: null,
      total: null,
      minQuantity,
      maxQuantity,
      note,
    }
  })
}

export function getBestQuote(quotes: SupplierQuote[]): SupplierQuote | undefined {
  return quotes
    .filter(
      (quote): quote is SupplierQuote & { unitPrice: number } =>
        quote.unitPrice !== null,
    )
    .sort(
      (a, b) =>
        a.unitPrice - b.unitPrice ||
        (a.minQuantity ?? 0) - (b.minQuantity ?? 0) ||
        a.supplierName.localeCompare(b.supplierName),
    )[0]
}

export function getStartingPrice(
  prices: SupplierPrice[],
  productId: string,
): number | null {
  const productPrices = prices.filter((price) => price.productId === productId)
  if (!productPrices.length) return null
  return Math.min(...productPrices.map((price) => price.unitPrice))
}

export function matchesProductSpec(
  need: Pick<PurchaseNeed, 'specification'>,
  product: Pick<Product, 'category' | 'size' | 'material' | 'unit'>,
): boolean {
  const { category, size, material, unit } = need.specification
  return (
    category === product.category &&
    size === product.size &&
    material === product.material &&
    unit === product.unit
  )
}

export function buildOrderItems(
  participants: ParticipantQuantity[],
  productId: string,
  unitPrice: number,
): GroupOrderItem[] {
  return participants.map((participant) => ({
    businessId: participant.businessId,
    productId,
    quantity: participant.quantity,
    unitPrice,
    subtotal: participant.quantity * unitPrice,
  }))
}
