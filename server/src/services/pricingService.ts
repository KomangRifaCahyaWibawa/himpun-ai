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

export type SpecificationField = 'category' | 'size' | 'material' | 'unit'
export type SpecificationInput = Partial<Record<SpecificationField, unknown>>

export interface SpecificationEvaluation {
  status: 'compatible' | 'incompatible' | 'uncertain'
  fields: Record<SpecificationField, 'match' | 'mismatch' | 'unknown'>
  mismatches: SpecificationField[]
  unknownFields: SpecificationField[]
}

export interface SupplierRef {
  id: string
  name: string
  description?: string | null
}

export interface SupplierQuote {
  supplierId: string
  supplierName: string
  supplierDescription: string | null
  unitPrice: number | null
  total: number | null
  minQuantity: number | null
  maxQuantity: number | null
  applicable: boolean
  isBest: boolean
  note: string
}

export type SupplierPriceStatus =
  | 'available'
  | 'below_minimum'
  | 'above_maximum'
  | 'unavailable'

export interface SupplierSelection {
  supplierId: string
  supplierName: string | null
  minQuantity: number
  maxQuantity: number
  unitPrice: number
}

export interface SupplierPriceComparison {
  totalQuantity: number
  productUnit: string
  status: SupplierPriceStatus
  best: SupplierSelection | null
  quotes: SupplierQuote[]
  minAvailable: number | null
  maxAvailable: number | null
  message: string
}

const INT32_MAX = 2_147_483_647
const SPEC_FIELDS: SpecificationField[] = [
  'category',
  'size',
  'material',
  'unit',
]

function formatRupiah(value: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(value)}`
}

export function normalizeSpecValue(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

export function evaluateSpecifications(
  snapshot: SpecificationInput,
  product: SpecificationInput,
): SpecificationEvaluation {
  const fields = {} as SpecificationEvaluation['fields']
  const mismatches: SpecificationField[] = []
  const unknownFields: SpecificationField[] = []

  for (const field of SPEC_FIELDS) {
    const snapshotValue = normalizeSpecValue(snapshot[field])
    const productValue = normalizeSpecValue(product[field])

    if (!snapshotValue || !productValue) {
      fields[field] = 'unknown'
      unknownFields.push(field)
    } else if (snapshotValue === productValue) {
      fields[field] = 'match'
    } else {
      fields[field] = 'mismatch'
      mismatches.push(field)
    }
  }

  return {
    status: mismatches.length
      ? 'incompatible'
      : unknownFields.length
        ? 'uncertain'
        : 'compatible',
    fields,
    mismatches,
    unknownFields,
  }
}

export function specificationsMatch(
  snapshot: SpecificationInput,
  product: SpecificationInput,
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

function sortApplicableTiers(prices: PriceTierInput[]): PriceTierInput[] {
  return [...prices].sort(
    (a, b) =>
      a.unitPrice - b.unitPrice ||
      a.minQuantity - b.minQuantity ||
      a.supplierId.localeCompare(b.supplierId),
  )
}

function selectPriceTier(
  totalQuantity: number,
  prices: PriceTierInput[],
): {
  usablePrices: PriceTierInput[]
  best: PriceTierInput | null
  minAvailable: number | null
  maxAvailable: number | null
  belowMinimum: boolean
  aboveMaximum: boolean
} {
  const usablePrices = prices.filter(isUsableTier)
  const matchingPrices = sortApplicableTiers(
    usablePrices.filter(
      (price) =>
        totalQuantity >= price.minQuantity && totalQuantity <= price.maxQuantity,
    ),
  )
  const minAvailable = usablePrices.length
    ? Math.min(...usablePrices.map((price) => price.minQuantity))
    : null
  const maxAvailable = usablePrices.length
    ? Math.max(...usablePrices.map((price) => price.maxQuantity))
    : null

  return {
    usablePrices,
    best: matchingPrices[0] ?? null,
    minAvailable,
    maxAvailable,
    belowMinimum: minAvailable !== null && totalQuantity < minAvailable,
    aboveMaximum: maxAvailable !== null && totalQuantity > maxAvailable,
  }
}

export function compareSupplierPrices(
  totalQuantity: number,
  prices: PriceTierInput[],
  suppliers: SupplierRef[] = [],
  productUnit = 'unit',
): SupplierPriceComparison {
  if (!Number.isInteger(totalQuantity) || totalQuantity < 1) {
    throw new AppError(
      422,
      'INVALID_QUANTITY',
      'Jumlah pembelian harus bilangan bulat positif.',
    )
  }

  const selection = selectPriceTier(totalQuantity, prices)
  const best = selection.best
  const bestSelection: SupplierSelection | null = best
    ? {
        supplierId: best.supplierId,
        supplierName: best.supplierName ?? null,
        minQuantity: best.minQuantity,
        maxQuantity: best.maxQuantity,
        unitPrice: best.unitPrice,
      }
    : null

  const supplierRefs: SupplierRef[] = suppliers.length
    ? suppliers
    : [
        ...new Map(
          selection.usablePrices.map((price) => [
            price.supplierId,
            {
              id: price.supplierId,
              name: price.supplierName ?? 'Supplier',
              description: null,
            },
          ]),
        ).values(),
      ]
  const supplierNameById = new Map(
    selection.usablePrices.map((price) => [
      price.supplierId,
      price.supplierName ?? null,
    ]),
  )

  const quotes: SupplierQuote[] = supplierRefs.map((supplier) => {
    const supplierPrices = selection.usablePrices.filter(
      (price) => price.supplierId === supplier.id,
    )
    const supplierName =
      supplier.name ||
      supplierNameById.get(supplier.id) ||
      'Supplier'

    if (!supplierPrices.length) {
      return {
        supplierId: supplier.id,
        supplierName,
        supplierDescription: supplier.description ?? null,
        unitPrice: null,
        total: null,
        minQuantity: null,
        maxQuantity: null,
        applicable: false,
        isBest: false,
        note: 'Belum ada data harga',
      }
    }

    const applicableTiers = sortApplicableTiers(
      supplierPrices.filter(
        (price) =>
          totalQuantity >= price.minQuantity &&
          totalQuantity <= price.maxQuantity,
      ),
    )
    const tier = applicableTiers[0]

    if (tier) {
      return {
        supplierId: supplier.id,
        supplierName,
        supplierDescription: supplier.description ?? null,
        unitPrice: tier.unitPrice,
        total: tier.unitPrice * totalQuantity,
        minQuantity: tier.minQuantity,
        maxQuantity: tier.maxQuantity,
        applicable: true,
        isBest: best?.supplierId === supplier.id,
        note: `Tier ${tier.minQuantity}-${tier.maxQuantity} ${productUnit}`,
      }
    }

    const minQuantity = Math.min(
      ...supplierPrices.map((price) => price.minQuantity),
    )
    const maxQuantity = Math.max(
      ...supplierPrices.map((price) => price.maxQuantity),
    )

    let note = 'Tidak ada tier untuk jumlah ini'
    if (totalQuantity < minQuantity) {
      note = `Minimum ${minQuantity} ${productUnit}`
    } else if (totalQuantity > maxQuantity) {
      note = 'Hubungi supplier'
    }

    return {
      supplierId: supplier.id,
      supplierName,
      supplierDescription: supplier.description ?? null,
      unitPrice: null,
      total: null,
      minQuantity,
      maxQuantity,
      applicable: false,
      isBest: false,
      note,
    }
  })

  let status: SupplierPriceStatus
  let message: string

  if (!selection.usablePrices.length) {
    status = 'unavailable'
    message = 'Data harga supplier untuk produk ini belum tersedia.'
  } else if (best) {
    status = 'available'
    const supplierLabel = best.supplierName ?? 'Supplier'
    message = `${supplierLabel} menawarkan harga terendah ${formatRupiah(best.unitPrice)} per ${productUnit} untuk tier ${best.minQuantity}-${best.maxQuantity} ${productUnit}. Total ${totalQuantity} ${productUnit} menjadi ${formatRupiah(totalQuantity * best.unitPrice)}.`
  } else if (selection.belowMinimum) {
    status = 'below_minimum'
    const minAvailable = selection.minAvailable ?? 0
    message = `Minimum pembelian saat ini ${minAvailable} ${productUnit}; tambah ${minAvailable - totalQuantity} ${productUnit} lagi atau ubah jumlah kebutuhan.`
  } else if (selection.aboveMaximum) {
    status = 'above_maximum'
    message = `Jumlah melebihi tier harga yang tersedia (maksimal ${selection.maxAvailable} ${productUnit}). Hubungi supplier untuk negosiasi harga langsung.`
  } else {
    status = 'unavailable'
    message = `Tidak ada tier harga yang berlaku untuk ${totalQuantity} ${productUnit}.`
  }

  return {
    totalQuantity,
    productUnit,
    status,
    best: bestSelection,
    quotes,
    minAvailable: selection.minAvailable,
    maxAvailable: selection.maxAvailable,
    message,
  }
}

export interface IndividualPurchaseEstimate {
  businessId: string
  quantity: number
  status: SupplierPriceStatus
  unitPrice: number | null
  total: number | null
  note: string
}

export interface GroupSavingsComparison {
  individualTotal: number | null
  groupTotal: number
  savings: number | null
  note: string
  participants: IndividualPurchaseEstimate[]
}

export function compareGroupVsIndividual(
  participantsInput: ParticipantQuantity[],
  prices: PriceTierInput[],
  groupTotal: number,
  productUnit = 'unit',
): GroupSavingsComparison {
  const participants = aggregateParticipants(participantsInput)
  const usablePrices = prices.filter(isUsableTier)

  const estimates: IndividualPurchaseEstimate[] = participants.map((participant) => {
    const selection = selectPriceTier(participant.quantity, usablePrices)
    const tier = selection.best

    if (tier) {
      const total = participant.quantity * tier.unitPrice
      if (!Number.isSafeInteger(total)) {
        return {
          businessId: participant.businessId,
          quantity: participant.quantity,
          status: 'unavailable',
          unitPrice: null,
          total: null,
          note: 'Total harga individu melebihi batas yang didukung.',
        }
      }
      return {
        businessId: participant.businessId,
        quantity: participant.quantity,
        status: 'available',
        unitPrice: tier.unitPrice,
        total,
        note: `Tier ${tier.minQuantity}-${tier.maxQuantity} ${productUnit}`,
      }
    }

    if (!usablePrices.length) {
      return {
        businessId: participant.businessId,
        quantity: participant.quantity,
        status: 'unavailable',
        unitPrice: null,
        total: null,
        note: 'Data harga supplier belum tersedia.',
      }
    }
    if (selection.belowMinimum) {
      const minAvailable = selection.minAvailable ?? 0
      return {
        businessId: participant.businessId,
        quantity: participant.quantity,
        status: 'below_minimum',
        unitPrice: null,
        total: null,
        note: `Minimum pembelian individu ${minAvailable} ${productUnit}; kurang ${minAvailable - participant.quantity} ${productUnit}.`,
      }
    }
    if (selection.aboveMaximum) {
      return {
        businessId: participant.businessId,
        quantity: participant.quantity,
        status: 'above_maximum',
        unitPrice: null,
        total: null,
        note: `Jumlah melebihi tier individual. Hubungi supplier.`,
      }
    }
    return {
      businessId: participant.businessId,
      quantity: participant.quantity,
      status: 'unavailable',
      unitPrice: null,
      total: null,
      note: `Tidak ada tier harga untuk ${participant.quantity} ${productUnit}.`,
    }
  })

  const allAvailable = estimates.every((estimate) => estimate.total !== null)
  const rawIndividualTotal = allAvailable
    ? estimates.reduce((sum, estimate) => sum + (estimate.total ?? 0), 0)
    : null
  const individualTotal =
    rawIndividualTotal !== null && Number.isSafeInteger(rawIndividualTotal)
      ? rawIndividualTotal
      : null
  const savings = individualTotal !== null ? individualTotal - groupTotal : null

  let note: string
  if (savings === null) {
    note =
      'Estimasi pembelian individu belum lengkap karena sebagian peserta belum memiliki tier harga yang berlaku.'
  } else if (savings > 0) {
    note = `Beli bersama menghemat ${formatRupiah(savings)} dibanding estimasi pembelian individu.`
  } else if (savings === 0) {
    note = 'Harga beli bersama sama dengan estimasi pembelian individu.'
  } else {
    note = `Estimasi pembelian individu lebih rendah ${formatRupiah(Math.abs(savings))} dari harga beli bersama pada tier ini.`
  }

  return {
    individualTotal,
    groupTotal,
    savings,
    note,
    participants: estimates,
  }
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

  const selection = selectPriceTier(totalQuantity, prices)
  if (!selection.usablePrices.length) {
    throw new AppError(
      422,
      'PRICE_UNAVAILABLE',
      'Data harga supplier untuk produk ini belum tersedia.',
    )
  }

  const best = selection.best
  if (!best) {
    if (selection.belowMinimum) {
      const minAvailable = selection.minAvailable ?? 0
      const deficit = minAvailable - totalQuantity
      throw new AppError(
        422,
        'MINIMUM_QUANTITY_NOT_MET',
        `Minimum pembelian saat ini ${minAvailable} ${productUnit}; tambah ${deficit} ${productUnit} lagi atau ubah jumlah kebutuhan.`,
        { minQuantity: minAvailable, deficit },
      )
    }

    if (selection.aboveMaximum) {
      throw new AppError(
        422,
        'SUPPLIER_CONTACT_REQUIRED',
        `Jumlah melebihi tier harga yang tersedia (maksimal ${selection.maxAvailable} ${productUnit}). Hubungi supplier untuk negosiasi harga langsung.`,
        { maxQuantity: selection.maxAvailable, action: 'contact_supplier' },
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
  const recommendation = `${supplierLabel} dipilih karena menawarkan harga terendah ${formatRupiah(unitPrice)} per ${productUnit} untuk tier ${best.minQuantity}-${best.maxQuantity} ${productUnit}. Total ${totalQuantity} ${productUnit} menjadi ${formatRupiah(totalAmount)}.`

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