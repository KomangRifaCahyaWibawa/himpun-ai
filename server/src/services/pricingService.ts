import { AppError } from '../utils/errors.js'

export interface ParticipantQuantity {
  businessId: string
  quantity: number
}

export interface PriceTierInput {
  supplierId: string
  supplierName?: string | null
  minQuantity: number
  maxQuantity: number
  unitPrice: number
}

export interface OrderAllocationItem {
  businessId: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface OrderPricingResult {
  supplierId: string
  supplierName: string | null
  unitPrice: number
  minQuantity: number
  maxQuantity: number
  totalQuantity: number
  totalAmount: number
  items: OrderAllocationItem[]
  recommendation: string
}

const INT32_MAX = 2_147_483_647

function formatRupiah(value: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(value)}`
}

function normalizeSpecValue(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

export function specificationsMatch(
  snapshot: Partial<Record<'category' | 'size' | 'material' | 'unit', unknown>>,
  product: Partial<Record<'category' | 'size' | 'material' | 'unit', unknown>>,
): boolean {
  return (
    normalizeSpecValue(snapshot.category) === normalizeSpecValue(product.category) &&
    normalizeSpecValue(snapshot.size) === normalizeSpecValue(product.size) &&
    normalizeSpecValue(snapshot.material) === normalizeSpecValue(product.material) &&
    normalizeSpecValue(snapshot.unit) === normalizeSpecValue(product.unit)
  )
}

export function aggregateParticipants(
  participants: ParticipantQuantity[],
): ParticipantQuantity[] {
  const quantities = new Map<string, number>()

  for (const participant of participants) {
    if (
      !participant.businessId ||
      !Number.isInteger(participant.quantity) ||
      participant.quantity < 1
    ) {
      throw new AppError(
        422,
        'INVALID_PARTICIPANT_QUANTITY',
        'Jumlah kebutuhan peserta harus bilangan bulat positif.',
      )
    }
    quantities.set(
      participant.businessId,
      (quantities.get(participant.businessId) ?? 0) + participant.quantity,
    )
  }

  if (!quantities.size) {
    throw new AppError(
      422,
      'NO_PARTICIPANTS',
      'Belum ada kebutuhan peserta yang dapat digabungkan.',
    )
  }

  return [...quantities.entries()]
    .map(([businessId, quantity]) => ({ businessId, quantity }))
    .sort((a, b) => a.businessId.localeCompare(b.businessId))
}

function isUsableTier(price: PriceTierInput): boolean {
  return (
    Number.isInteger(price.unitPrice) &&
    price.unitPrice >= 0 &&
    Number.isInteger(price.minQuantity) &&
    price.minQuantity > 0 &&
    Number.isInteger(price.maxQuantity) &&
    price.maxQuantity >= price.minQuantity
  )
}

export function calculateOrderPricing(
  participantsInput: ParticipantQuantity[],
  prices: PriceTierInput[],
  productUnit = 'unit',
): OrderPricingResult {
  const participants = aggregateParticipants(participantsInput)
  const totalQuantity = participants.reduce(
    (sum, participant) => sum + participant.quantity,
    0,
  )

  if (totalQuantity > INT32_MAX) {
    throw new AppError(
      422,
      'ORDER_TOTAL_TOO_LARGE',
      'Total jumlah pesanan melebihi batas yang didukung.',
    )
  }

  const usablePrices = prices.filter(isUsableTier)
  if (!usablePrices.length) {
    throw new AppError(
      422,
      'PRICE_UNAVAILABLE',
      'Data harga supplier untuk produk ini belum tersedia.',
    )
  }

  const matchingPrices = usablePrices
    .filter(
      (price) =>
        totalQuantity >= price.minQuantity && totalQuantity <= price.maxQuantity,
    )
    .sort(
      (a, b) =>
        a.unitPrice - b.unitPrice ||
        a.minQuantity - b.minQuantity ||
        a.supplierId.localeCompare(b.supplierId),
    )

  const best = matchingPrices[0]
  if (!best) {
    const minAvailable = Math.min(
      ...usablePrices.map((price) => price.minQuantity),
    )
    const maxAvailable = Math.max(
      ...usablePrices.map((price) => price.maxQuantity),
    )

    if (totalQuantity < minAvailable) {
      const deficit = minAvailable - totalQuantity
      throw new AppError(
        422,
        'MINIMUM_QUANTITY_NOT_MET',
        `Minimum pembelian saat ini ${minAvailable} ${productUnit}; tambah ${deficit} ${productUnit} lagi atau ubah jumlah kebutuhan.`,
        { minQuantity: minAvailable, deficit },
      )
    }

    if (totalQuantity > maxAvailable) {
      throw new AppError(
        422,
        'SUPPLIER_CONTACT_REQUIRED',
        `Jumlah melebihi tier harga yang tersedia (maksimal ${maxAvailable} ${productUnit}). Hubungi supplier untuk negosiasi harga langsung.`,
        { maxQuantity: maxAvailable, action: 'contact_supplier' },
      )
    }

    throw new AppError(
      422,
      'PRICE_UNAVAILABLE',
      `Tidak ada tier harga yang berlaku untuk ${totalQuantity} ${productUnit}.`,
    )
  }

  const unitPrice = best.unitPrice
  const items: OrderAllocationItem[] = participants.map((participant) => {
    const subtotal = participant.quantity * unitPrice
    if (!Number.isSafeInteger(subtotal) || subtotal > INT32_MAX) {
      throw new AppError(
        422,
        'ORDER_TOTAL_TOO_LARGE',
        'Total pembagian biaya melebihi batas yang didukung.',
      )
    }
    return {
      businessId: participant.businessId,
      quantity: participant.quantity,
      unitPrice,
      subtotal,
    }
  })

  const totalAmount = totalQuantity * unitPrice
  if (!Number.isSafeInteger(totalAmount) || totalAmount > INT32_MAX) {
    throw new AppError(
      422,
      'ORDER_TOTAL_TOO_LARGE',
      'Total harga pesanan melebihi batas yang didukung.',
    )
  }

  const sumSubtotals = items.reduce((sum, item) => sum + item.subtotal, 0)
  if (sumSubtotals !== totalAmount) {
    throw new Error('Allocation total mismatch')
  }

  const supplierLabel = best.supplierName ?? 'Supplier'
  const recommendation = `${supplierLabel} dipilih karena menawarkan harga terendah ${formatRupiah(unitPrice)} per ${productUnit} untuk tier ${best.minQuantity}–${best.maxQuantity} ${productUnit}. Total ${totalQuantity} ${productUnit} menjadi ${formatRupiah(totalAmount)}.`

  return {
    supplierId: best.supplierId,
    supplierName: best.supplierName ?? null,
    unitPrice,
    minQuantity: best.minQuantity,
    maxQuantity: best.maxQuantity,
    totalQuantity,
    totalAmount,
    items,
    recommendation,
  }
}
