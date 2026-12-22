import { seedData } from '../../data/dummy'
import type {
  AgentRunResult,
  AgentStep,
  SupplierQuote,
} from '../../types/demo'
import { formatRupiah } from '../../utils/format'
import {
  buildOrderItems,
  getBestQuote,
  getSupplierQuotes,
  matchesProductSpec,
} from '../../utils/pricing'

export const DEMO_BUSINESS_ID = 'biz-1'

export const demoProducts = seedData.products

export function demoBusinessName(businessId: string): string {
  return (
    seedData.businesses.find((business) => business.id === businessId)?.name ??
    'UMKM Demo'
  )
}

export interface DemoActiveNeed {
  id: string
  businessId: string
  businessName: string
  quantity: number
}

export function getDemoActiveNeeds(productId: string): DemoActiveNeed[] {
  const product = seedData.products.find((item) => item.id === productId)
  if (!product) return []
  return seedData.needs
    .filter(
      (need) => need.status === 'open' && matchesProductSpec(need, product),
    )
    .map((need) => ({
      id: need.id,
      businessId: need.businessId,
      businessName: demoBusinessName(need.businessId),
      quantity: need.quantity,
    }))
}

// Pratinjau murni: membaca seedData tanpa menulis draft atau persetujuan.
export function runDemoAgent(productId: string): AgentRunResult {
  const currentBusiness = seedData.businesses.find(
    (business) => business.id === DEMO_BUSINESS_ID,
  )
  if (!currentBusiness) {
    return {
      kind: 'warning',
      message: 'Sesi UMKM demo tidak ditemukan.',
      steps: [
        {
          tool: 'get_business_needs',
          label: 'Mengambil kebutuhan UMKM',
          summary: 'Data UMKM demo tidak ditemukan.',
          status: 'failed',
        },
      ],
    }
  }

  const product = seedData.products.find((item) => item.id === productId)
  if (!product) {
    return {
      kind: 'warning',
      message: 'Produk yang dipilih tidak ditemukan di katalog.',
      steps: [
        {
          tool: 'find_matching_products',
          label: 'Mencocokkan produk & spesifikasi',
          summary: 'Produk tidak ditemukan di katalog.',
          status: 'failed',
        },
      ],
    }
  }

  const allOpenNeeds = seedData.needs.filter((need) => need.status === 'open')
  const openBusinessCount = new Set(
    allOpenNeeds.map((need) => need.businessId),
  ).size
  const stepGetNeeds: AgentStep = {
    tool: 'get_business_needs',
    label: 'Mengambil kebutuhan UMKM',
    summary: allOpenNeeds.length
      ? `${allOpenNeeds.length} kebutuhan aktif dari ${openBusinessCount} UMKM terbaca.`
      : 'Belum ada kebutuhan aktif yang tercatat.',
    status: 'done',
  }

  const matchedNeeds = allOpenNeeds.filter((need) =>
    matchesProductSpec(need, product),
  )
  if (!matchedNeeds.length) {
    return {
      kind: 'warning',
      message: `Belum ada kebutuhan aktif yang cocok dengan ${product.name} (${product.size}, ${product.material}). Coba produk lain atau ajukan kebutuhan baru terlebih dahulu.`,
      steps: [
        stepGetNeeds,
        {
          tool: 'find_matching_products',
          label: 'Mencocokkan produk & spesifikasi',
          summary:
            'Tidak ada kebutuhan aktif yang cocok dengan spesifikasi produk ini.',
          status: 'failed',
        },
      ],
      productId: product.id,
    }
  }

  if (!matchedNeeds.some((need) => need.businessId === currentBusiness.id)) {
    return {
      kind: 'warning',
      message: `UMKM demo belum mengajukan kebutuhan untuk ${product.name}. Ajukan kebutuhan Anda terlebih dahulu agar bisa ikut dalam group order.`,
      steps: [
        stepGetNeeds,
        {
          tool: 'find_matching_products',
          label: 'Mencocokkan produk & spesifikasi',
          summary: `${matchedNeeds.length} kebutuhan cocok, tetapi UMKM demo belum memiliki kebutuhan aktif untuk produk ini.`,
          status: 'failed',
        },
      ],
      productId: product.id,
    }
  }

  const stepMatch: AgentStep = {
    tool: 'find_matching_products',
    label: 'Mencocokkan produk & spesifikasi',
    summary: `${matchedNeeds.length} kebutuhan cocok: ${product.size}, ${product.material}, satuan ${product.unit}.`,
    status: 'done',
  }

  const quantities = new Map<string, number>()
  for (const need of matchedNeeds) {
    quantities.set(
      need.businessId,
      (quantities.get(need.businessId) ?? 0) + need.quantity,
    )
  }
  const participants = [...quantities.entries()].map(
    ([businessId, quantity]) => ({ businessId, quantity }),
  )
  const totalQuantity = participants.reduce(
    (sum, participant) => sum + participant.quantity,
    0,
  )
  const splitSummary = participants
    .map(
      (participant) =>
        `${demoBusinessName(participant.businessId)} ${participant.quantity}`,
    )
    .join(', ')
  const stepCalculate: AgentStep = {
    tool: 'calculate_group_order',
    label: 'Menghitung kebutuhan kolektif',
    summary: `Total ${totalQuantity} ${product.unit} dari ${participants.length} UMKM: ${splitSummary}.`,
    status: 'done',
  }

  const quotes = getSupplierQuotes(
    seedData.supplierPrices,
    product.id,
    seedData.suppliers,
    totalQuantity,
  )
  const best = getBestQuote(quotes)

  if (!best || best.unitPrice === null) {
    const productPrices = seedData.supplierPrices.filter(
      (price) => price.productId === product.id,
    )
    let hint = 'Jumlah belum masuk rentang tier harga yang tersedia.'
    let compareSummary = `Tidak ada harga yang berlaku untuk ${totalQuantity} ${product.unit}.`
    if (!productPrices.length) {
      hint = 'Data harga supplier untuk produk ini belum tersedia.'
    } else {
      const minAvailable = Math.min(
        ...productPrices.map((price) => price.minQuantity),
      )
      const maxAvailable = Math.max(
        ...productPrices.map((price) => price.maxQuantity),
      )
      if (totalQuantity < minAvailable) {
        hint = `Minimum pembelian saat ini ${minAvailable} ${product.unit}; tambah ${minAvailable - totalQuantity} ${product.unit} lagi atau ubah jumlah kebutuhan.`
      } else if (totalQuantity > maxAvailable) {
        hint = `Jumlah di atas tier harga yang tersedia (maksimal ${maxAvailable} ${product.unit}). Hubungi supplier untuk negosiasi harga langsung.`
        compareSummary = `Tidak ada tier untuk ${totalQuantity} ${product.unit}; hubungi supplier untuk negosiasi langsung.`
      }
    }

    return {
      kind: 'warning',
      message: `Belum ada tier harga yang berlaku untuk ${totalQuantity} ${product.unit}, jadi draft tidak dibuat. ${hint}`,
      steps: [
        stepGetNeeds,
        stepMatch,
        stepCalculate,
        {
          tool: 'compare_supplier_prices',
          label: 'Membandingkan harga supplier',
          summary: compareSummary,
          status: 'failed',
        },
      ],
      productId: product.id,
      totalQuantity,
      quotes,
    }
  }

  const unitPrice = best.unitPrice
  const totalAmount = totalQuantity * unitPrice
  const tierRange = `${best.minQuantity}–${best.maxQuantity}`
  const stepCompare: AgentStep = {
    tool: 'compare_supplier_prices',
    label: 'Membandingkan harga supplier',
    summary: `${best.supplierName} terendah: ${formatRupiah(unitPrice)}/${product.unit} untuk tier ${tierRange} unit.`,
    status: 'done',
  }

  const prefix = `GO-${new Date().getFullYear()}-`
  const maxSequence = seedData.groupOrders.reduce((max, order) => {
    if (!order.orderNumber.startsWith(prefix)) return max
    const sequence = Number.parseInt(
      order.orderNumber.slice(prefix.length),
      10,
    )
    return Number.isFinite(sequence) ? Math.max(max, sequence) : max
  }, 0)
  const orderNumber = `${prefix}${String(maxSequence + 1).padStart(3, '0')}`
  const items = buildOrderItems(participants, product.id, unitPrice)
  const recommendation = `${best.supplierName} dipilih karena menawarkan harga terendah ${formatRupiah(unitPrice)} per ${product.unit} untuk tier ${tierRange} ${product.unit}. Total ${totalQuantity} ${product.unit} menjadi ${formatRupiah(totalAmount)}.`
  const stepCreateDraft: AgentStep = {
    tool: 'create_order_draft',
    label: 'Menyusun pratinjau draft group order',
    summary: `Pratinjau ${orderNumber} (simulasi, tidak disimpan): ${totalQuantity} ${product.unit} × ${formatRupiah(unitPrice)} = ${formatRupiah(totalAmount)}. Menunggu persetujuan ${participants.length} UMKM.`,
    status: 'done',
  }

  return {
    kind: 'success',
    message: `Pratinjau draft ${orderNumber} siap ditinjau. ${participants.length} UMKM perlu menyetujui sebelum pesanan dapat difinalisasi. Simulasi ini tidak menyimpan draft ke database.`,
    steps: [
      stepGetNeeds,
      stepMatch,
      stepCalculate,
      stepCompare,
      stepCreateDraft,
    ],
    productId: product.id,
    supplierId: best.supplierId,
    totalQuantity,
    unitPrice,
    totalAmount,
    quotes: quotes as SupplierQuote[],
    items,
    orderNumber,
    recommendation,
  }
}
