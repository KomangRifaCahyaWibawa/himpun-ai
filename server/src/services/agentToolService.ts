import type { SupabaseClient } from '@supabase/supabase-js'
import { getAdminClient } from '../config/supabase.js'
import type {
  BusinessRow,
  ProductRow,
  PurchaseNeedRow,
  SpecificationSnapshot,
} from '../types/index.js'
import { createGroupOrderBodySchema } from '../types/schemas.js'
import type { ProfileDto } from '../utils/mappers.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import {
  calculateOrderPricing,
  compareGroupVsIndividual,
  compareSupplierPrices,
  evaluateSpecifications,
  type IndividualPurchaseEstimate,
  type ParticipantQuantity,
  type PriceTierInput,
  type SpecificationEvaluation,
  type SpecificationInput,
  type SupplierPriceComparison,
  type SupplierRef,
} from './pricingService.js'
import { createGroupOrderDraft } from './orderService.js'

function oneEmbedded<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function productSpec(product: ProductRow): SpecificationInput {
  return {
    category: product.category,
    size: product.size,
    material: product.material,
    unit: product.unit,
  }
}

interface NeedWithDetailsRow extends PurchaseNeedRow {
  product?: ProductRow | ProductRow[] | null
  business?: BusinessRow | BusinessRow[] | null
}

export interface BusinessNeedDto {
  needId: string
  businessId: string
  businessName: string
  productId: string
  productName: string
  quantity: number
  specification: SpecificationSnapshot
  note: string
  status: PurchaseNeedRow['status']
  createdAt: string
}

export interface MatchingNeedDto extends BusinessNeedDto {
  evaluation: SpecificationEvaluation
}

export interface MatchingProductDto {
  productId: string
  productName: string
  category: string
  size: string | null
  material: string | null
  unit: string
  compatibility: 'compatible' | 'uncertain'
  uncertainCount: number
  matchingNeeds: MatchingNeedDto[]
  totalQuantity: number
  participantCount: number
}

export interface ExcludedNeedDto {
  needId: string
  businessId: string
  businessName: string
  productId: string
  quantity: number
  reason: 'not_open' | 'product_mismatch' | 'incompatible' | 'uncertain'
  note: string
}

export interface GroupSavingsDto {
  individualTotal: number | null
  groupTotal: number
  savings: number | null
  note: string
  participants: Array<IndividualPurchaseEstimate & { businessName: string }>
}

export interface GroupOrderCalculationDto {
  productId: string
  productName: string
  productCategory: string
  productSize: string | null
  productMaterial: string | null
  productUnit: string
  totalQuantity: number
  includedNeedIds: string[]
  excludedNeeds: ExcludedNeedDto[]
  participants: Array<{
    businessId: string
    businessName: string
    quantity: number
    unitPrice: number
    subtotal: number
  }>
  supplierComparison: SupplierPriceComparison
  pricing: {
    unitPrice: number
    totalAmount: number
    minQuantity: number
    maxQuantity: number
    supplierId: string
    supplierName: string | null
    recommendation: string
  }
  savings: GroupSavingsDto
}

export interface OrderDraftDto {
  groupOrderId: string
  orderNumber: string
  status: string
  productId: string
  productName: string
  productUnit: string
  supplierId: string
  supplierName: string | null
  totalQuantity: number
  totalAmount: number
  recommendation: string
  items: Array<{
    businessId: string
    businessName: string
    quantity: number
    unitPrice: number
    subtotal: number
  }>
  approvals: Array<{
    businessId: string
    businessName: string
    status: string
  }>
  createdAt: string
}

function toBusinessNeedDto(need: NeedWithDetailsRow): BusinessNeedDto {
  return {
    needId: need.id,
    businessId: need.business_id,
    businessName: oneEmbedded(need.business)?.name ?? 'UMKM',
    productId: need.product_id,
    productName: oneEmbedded(need.product)?.name ?? 'Produk',
    quantity: need.quantity,
    specification: need.specification_snapshot as SpecificationSnapshot,
    note: need.note,
    status: need.status,
    createdAt: need.created_at,
  }
}

async function loadProduct(
  userClient: SupabaseClient,
  productId: string,
): Promise<ProductRow> {
  const { data, error } = await userClient
    .from('products')
    .select('*')
    .eq('id', productId)
    .maybeSingle()

  if (error) throw mapDatabaseError(error, 'Gagal memeriksa produk.')
  if (!data) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.')
  }
  return data as ProductRow
}

async function loadPriceTiers(
  userClient: SupabaseClient,
  productId: string,
): Promise<PriceTierInput[]> {
  const { data, error } = await userClient
    .from('supplier_prices')
    .select(
      'id, supplier_id, product_id, min_quantity, max_quantity, unit_price, supplier:suppliers(name)',
    )
    .eq('product_id', productId)

  if (error) throw mapDatabaseError(error, 'Gagal mengambil harga supplier.')

  return (data ?? []).map((row) => ({
    supplierId: row.supplier_id,
    supplierName: oneEmbedded(row.supplier)?.name ?? null,
    minQuantity: row.min_quantity,
    maxQuantity: row.max_quantity,
    unitPrice: row.unit_price,
  }))
}

async function loadSupplierRefs(userClient: SupabaseClient): Promise<SupplierRef[]> {
  const { data, error } = await userClient
    .from('suppliers')
    .select('id, name, description')

  if (error) throw mapDatabaseError(error, 'Gagal mengambil data supplier.')

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
  }))
}

// Collective open needs are readable for group matching; non-open needs stay
// visible only to their owning business (or admin). Mirrors purchase_needs RLS.
function canAccessNeed(need: NeedWithDetailsRow, profile: ProfileDto): boolean {
  return (
    profile.role === 'admin' ||
    need.status === 'open' ||
    need.business_id === profile.businessId
  )
}

async function fetchAccessibleNeeds(
  profile: ProfileDto,
  needIds: string[],
): Promise<NeedWithDetailsRow[]> {
  const uniqueIds = [...new Set(needIds)]
  if (!uniqueIds.length) return []

  const admin = getAdminClient()
  const { data, error } = await admin
    .from('purchase_needs')
    .select('*, product:products(*), business:businesses(id, name)')
    .in('id', uniqueIds)

  if (error) throw mapDatabaseError(error, 'Gagal mengambil kebutuhan pembelian.')

  const needs = (data ?? []) as NeedWithDetailsRow[]
  if (needs.length !== uniqueIds.length) {
    throw new AppError(
      404,
      'NEED_NOT_FOUND',
      'Sebagian kebutuhan pembelian tidak ditemukan.',
    )
  }
  if (!needs.every((need) => canAccessNeed(need, profile))) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Anda tidak memiliki akses ke sebagian kebutuhan pembelian.',
    )
  }
  return needs
}

export async function getBusinessNeeds(
  userClient: SupabaseClient,
  profile: ProfileDto,
  filter?: { status?: string; productId?: string; category?: string },
): Promise<BusinessNeedDto[]> {
  const admin = getAdminClient()
  const status = filter?.status ?? 'open'
  let request = admin
    .from('purchase_needs')
    .select(
      '*, product:products(id, name, category, size, material, unit), business:businesses(id, name)',
    )
    .eq('status', status)
    .order('created_at', { ascending: false })

  if (profile.role !== 'admin' && status !== 'open') {
    request = request.eq('business_id', profile.businessId)
  }
  if (filter?.productId) request = request.eq('product_id', filter.productId)
  if (filter?.category) {
    const { data: products, error: productsError } = await userClient
      .from('products')
      .select('id')
      .eq('category', filter.category)
    if (productsError) {
      throw mapDatabaseError(productsError, 'Gagal memeriksa kategori produk.')
    }
    if (!products?.length) return []
    request = request.in('product_id', products.map((p) => p.id))
  }

  const { data, error } = await request
  if (error) throw mapDatabaseError(error, 'Gagal mengambil kebutuhan pembelian.')

  return ((data ?? []) as NeedWithDetailsRow[]).map(toBusinessNeedDto)
}

export async function findMatchingProducts(
  userClient: SupabaseClient,
  profile: ProfileDto,
  needIds: string[],
): Promise<MatchingProductDto[]> {
  const needs = await fetchAccessibleNeeds(profile, needIds)
  const openNeeds = needs.filter((need) => need.status === 'open')
  if (!openNeeds.length) return []

  const productIds = [...new Set(openNeeds.map((need) => need.product_id))]
  const { data: productsData, error: productsError } = await userClient
    .from('products')
    .select('*')
    .in('id', productIds)

  if (productsError) throw mapDatabaseError(productsError, 'Gagal mengambil produk.')
  const products = (productsData ?? []) as ProductRow[]

  const results: MatchingProductDto[] = []

  for (const product of products) {
    const matchingNeeds: MatchingNeedDto[] = []
    const businessIds = new Set<string>()
    let totalQuantity = 0

    for (const need of openNeeds) {
      if (need.product_id !== product.id) continue
      const evaluation = evaluateSpecifications(
        need.specification_snapshot,
        productSpec(product),
      )
      if (evaluation.status === 'incompatible') continue

      matchingNeeds.push({
        ...toBusinessNeedDto(need),
        evaluation,
      })
      totalQuantity += need.quantity
      businessIds.add(need.business_id)
    }

    if (!matchingNeeds.length) continue
    const uncertainCount = matchingNeeds.filter(
      (need) => need.evaluation.status === 'uncertain',
    ).length

    results.push({
      productId: product.id,
      productName: product.name,
      category: product.category,
      size: product.size,
      material: product.material,
      unit: product.unit,
      compatibility: uncertainCount > 0 ? 'uncertain' : 'compatible',
      uncertainCount,
      matchingNeeds,
      totalQuantity,
      participantCount: businessIds.size,
    })
  }

  return results.sort(
    (a, b) =>
      b.totalQuantity - a.totalQuantity ||
      a.productName.localeCompare(b.productName),
  )
}

export async function compareSupplierPricesTool(
  userClient: SupabaseClient,
  _profile: ProfileDto,
  productId: string,
  totalQuantity: number,
): Promise<SupplierPriceComparison> {
  const product = await loadProduct(userClient, productId)
  const prices = await loadPriceTiers(userClient, productId)
  const suppliers = await loadSupplierRefs(userClient)

  return compareSupplierPrices(totalQuantity, prices, suppliers, product.unit)
}

export async function calculateGroupOrderTool(
  userClient: SupabaseClient,
  profile: ProfileDto,
  productId: string,
  needIds: string[],
): Promise<GroupOrderCalculationDto> {
  const product = await loadProduct(userClient, productId)
  const needs = await fetchAccessibleNeeds(profile, needIds)

  const excludedNeeds: ExcludedNeedDto[] = []
  const compatibleNeeds: NeedWithDetailsRow[] = []

  for (const need of needs) {
    const businessName = oneEmbedded(need.business)?.name ?? 'UMKM'
    const base = {
      needId: need.id,
      businessId: need.business_id,
      businessName,
      productId: need.product_id,
      quantity: need.quantity,
    }

    if (need.status !== 'open') {
      excludedNeeds.push({
        ...base,
        reason: 'not_open',
        note: `Status kebutuhan: ${need.status}.`,
      })
      continue
    }
    if (need.product_id !== product.id) {
      excludedNeeds.push({
        ...base,
        reason: 'product_mismatch',
        note: 'Produk kebutuhan berbeda dari produk yang dihitung.',
      })
      continue
    }

    const evaluation = evaluateSpecifications(
      need.specification_snapshot,
      productSpec(product),
    )
    if (evaluation.status === 'incompatible') {
      excludedNeeds.push({
        ...base,
        reason: 'incompatible',
        note: `Spesifikasi tidak cocok: ${evaluation.mismatches.join(', ')}.`,
      })
      continue
    }
    if (evaluation.status === 'uncertain') {
      excludedNeeds.push({
        ...base,
        reason: 'uncertain',
        note: `Spesifikasi belum lengkap (${evaluation.unknownFields.join(', ')}); belum dapat dipastikan cocok.`,
      })
      continue
    }

    compatibleNeeds.push(need)
  }

  const hasOpenNeeds = needs.some((need) => need.status === 'open')
  if (!hasOpenNeeds) {
    throw new AppError(
      422,
      'NO_OPEN_NEEDS',
      'Tidak ada kebutuhan dengan status open yang dapat digabungkan.',
    )
  }
  if (!compatibleNeeds.length) {
    throw new AppError(
      422,
      'NO_COMPATIBLE_NEEDS',
      'Tidak ada kebutuhan yang dapat dipastikan cocok: spesifikasi tidak cocok atau belum lengkap.',
    )
  }

  const prices = await loadPriceTiers(userClient, product.id)
  const participantInputs: ParticipantQuantity[] = compatibleNeeds.map((need) => ({
    businessId: need.business_id,
    quantity: need.quantity,
  }))
  const pricing = calculateOrderPricing(participantInputs, prices, product.unit)

  const suppliers = await loadSupplierRefs(userClient)
  const supplierComparison = compareSupplierPrices(
    pricing.totalQuantity,
    prices,
    suppliers,
    product.unit,
  )

  const businessNames = new Map<string, string>()
  for (const need of compatibleNeeds) {
    if (!businessNames.has(need.business_id)) {
      businessNames.set(
        need.business_id,
        oneEmbedded(need.business)?.name ?? 'UMKM',
      )
    }
  }

  const participants = pricing.items.map((item) => ({
    businessId: item.businessId,
    businessName: businessNames.get(item.businessId) ?? 'UMKM',
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    subtotal: item.subtotal,
  }))

  const savingsBase = compareGroupVsIndividual(
    participantInputs,
    prices,
    pricing.totalAmount,
    product.unit,
  )
  const savings: GroupSavingsDto = {
    ...savingsBase,
    participants: savingsBase.participants.map((estimate) => ({
      ...estimate,
      businessName: businessNames.get(estimate.businessId) ?? 'UMKM',
    })),
  }

  return {
    productId: product.id,
    productName: product.name,
    productCategory: product.category,
    productSize: product.size,
    productMaterial: product.material,
    productUnit: product.unit,
    totalQuantity: pricing.totalQuantity,
    includedNeedIds: compatibleNeeds.map((need) => need.id),
    excludedNeeds,
    participants,
    supplierComparison,
    pricing: {
      unitPrice: pricing.unitPrice,
      totalAmount: pricing.totalAmount,
      minQuantity: pricing.minQuantity,
      maxQuantity: pricing.maxQuantity,
      supplierId: pricing.supplierId,
      supplierName: pricing.supplierName,
      recommendation: pricing.recommendation,
    },
    savings,
  }
}

export async function createOrderDraftTool(
  userClient: SupabaseClient,
  profile: ProfileDto,
  productId: string,
  needIds: string[],
  supplierId?: string,
): Promise<OrderDraftDto> {
  const calculation = await calculateGroupOrderTool(
    userClient,
    profile,
    productId,
    needIds,
  )

  if (calculation.excludedNeeds.length > 0) {
    const hasUncertain = calculation.excludedNeeds.some(
      (need) => need.reason === 'uncertain',
    )
    throw new AppError(
      422,
      'NEED_INCOMPATIBLE',
      hasUncertain
        ? 'Sebagian kebutuhan spesifikasinya belum lengkap sehingga belum dapat dipastikan cocok. Gunakan hanya need_ids yang kompatibel.'
        : 'Semua kebutuhan yang dipilih harus berstatus open dan cocok dengan produk. Gunakan need_ids dari includedNeedIds.',
    )
  }

  if (supplierId && supplierId !== calculation.pricing.supplierId) {
    throw new AppError(
      422,
      'SUPPLIER_NOT_RECOMMENDED',
      'Draft hanya dapat dibuat dengan supplier terbaik hasil perhitungan backend.',
    )
  }

  const validatedBody = createGroupOrderBodySchema.parse({
    productId,
    needIds,
  })
  const draft = await createGroupOrderDraft(userClient, profile, validatedBody)

  return {
    groupOrderId: draft.id,
    orderNumber: draft.orderNumber,
    status: draft.status,
    productId: draft.productId ?? productId,
    productName: calculation.productName,
    productUnit: calculation.productUnit,
    supplierId: draft.supplierId,
    supplierName: draft.supplier?.name ?? calculation.pricing.supplierName,
    totalQuantity: draft.totalQuantity,
    totalAmount: draft.totalAmount,
    recommendation: draft.recommendation ?? '',
    items: draft.items.map((item) => ({
      businessId: item.businessId,
      businessName: item.businessName ?? 'UMKM',
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
    })),
    approvals: draft.approvals.map((approval) => ({
      businessId: approval.businessId,
      businessName: approval.businessName ?? 'UMKM',
      status: approval.status,
    })),
    createdAt: draft.createdAt,
  }
}
