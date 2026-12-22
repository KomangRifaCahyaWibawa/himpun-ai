import type { SupabaseClient } from '@supabase/supabase-js'
import { getAdminClient } from '../config/supabase.js'
import type {
  ApprovalRow,
  GroupOrderItemRow,
  GroupOrderRow,
  ProductRow,
  PurchaseNeedRow,
  SupplierPriceRow,
  SupplierRow,
} from '../types/index.js'
import type { CreateGroupOrderBody } from '../types/schemas.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import {
  mapGroupOrder,
  type GroupOrderDto,
  type ProfileDto,
} from '../utils/mappers.js'
import {
  calculateOrderPricing,
  specificationsMatch,
  type PriceTierInput,
} from './pricingService.js'

const ORDER_HYDRATE_SELECT =
  '*, supplier:suppliers(id, name, description, created_at, updated_at), items:group_order_items(id, group_order_id, business_id, product_id, quantity, unit_price, subtotal, created_at, business:businesses(name), product:products(name, unit)), approvals:approvals(id, group_order_id, business_id, status, rejection_reason, responded_at, created_at, updated_at, business:businesses(name))'

interface OrderHydrateRow extends GroupOrderRow {
  supplier?: SupplierRow | SupplierRow[] | null
  items?: Array<
    GroupOrderItemRow & {
      business?: { name?: string | null } | { name?: string | null }[] | null
      product?: { name?: string | null; unit?: string | null } | { name?: string | null; unit?: string | null }[] | null
    }
  > | null
  approvals?: Array<
    ApprovalRow & {
      business?: { name?: string | null } | { name?: string | null }[] | null
    }
  > | null
}

interface NeedProductRow extends ProductRow {}
interface PriceWithSupplierRow extends SupplierPriceRow {
  supplier?: { name?: string | null } | { name?: string | null }[] | null
}

function oneEmbedded<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

async function loadVisibleOrderIds(
  userClient: SupabaseClient,
): Promise<string[]> {
  const { data, error } = await userClient
    .from('group_orders')
    .select('id')
    .order('created_at', { ascending: false })

  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil daftar group order.')
  }
  return ((data ?? []) as Array<{ id: string }>).map((row) => row.id)
}

// Service role is used here only to hydrate related rows (all participants'
// approvals and business names) after userClient RLS has confirmed the orders
// are visible to this user.
export async function loadOrdersHydrated(
  admin: SupabaseClient,
  orderIds: string[],
): Promise<GroupOrderDto[]> {
  if (!orderIds.length) return []

  const { data, error } = await admin
    .from('group_orders')
    .select(ORDER_HYDRATE_SELECT)
    .in('id', orderIds)
    .order('created_at', { ascending: false })

  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil data group order.')
  }

  return ((data ?? []) as OrderHydrateRow[])
    .map(mapGroupOrder)
    .sort(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
    )
}

async function assertOrderAccess(
  userClient: SupabaseClient,
  admin: SupabaseClient,
  orderId: string,
): Promise<void> {
  const { data: visible, error: visibleError } = await userClient
    .from('group_orders')
    .select('id')
    .eq('id', orderId)
    .maybeSingle()

  if (visibleError) {
    throw mapDatabaseError(visibleError, 'Gagal memeriksa akses group order.')
  }
  if (visible) return

  // RLS returned no row. Distinguish forbidden from not found without
  // exposing any order details.
  const { data: exists, error: existsError } = await admin
    .from('group_orders')
    .select('id')
    .eq('id', orderId)
    .maybeSingle()

  if (existsError) {
    throw mapDatabaseError(existsError, 'Gagal memeriksa group order.')
  }
  if (exists) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Anda bukan peserta group order ini.',
    )
  }
  throw new AppError(
    404,
    'GROUP_ORDER_NOT_FOUND',
    'Group order tidak ditemukan.',
  )
}

export async function listGroupOrders(
  userClient: SupabaseClient,
): Promise<GroupOrderDto[]> {
  const visibleIds = await loadVisibleOrderIds(userClient)
  return loadOrdersHydrated(getAdminClient(), visibleIds)
}

export async function getGroupOrder(
  userClient: SupabaseClient,
  orderId: string,
): Promise<GroupOrderDto> {
  const admin = getAdminClient()
  await assertOrderAccess(userClient, admin, orderId)
  const [order] = await loadOrdersHydrated(admin, [orderId])
  if (!order) {
    throw new AppError(
      404,
      'GROUP_ORDER_NOT_FOUND',
      'Group order tidak ditemukan.',
    )
  }
  return order
}

export async function getGroupOrderItems(
  userClient: SupabaseClient,
  orderId: string,
): Promise<GroupOrderDto['items']> {
  const order = await getGroupOrder(userClient, orderId)
  return order.items
}

async function generateOrderNumber(admin: SupabaseClient): Promise<string> {
  const prefix = `GO-${new Date().getFullYear()}-`
  const { data, error } = await admin
    .from('group_orders')
    .select('order_number')
    .like('order_number', `${prefix}%`)

  if (error) {
    throw mapDatabaseError(error, 'Gagal membuat nomor group order.')
  }

  let maxSequence = 0
  for (const row of (data ?? []) as Array<{ order_number: string }>) {
    const sequence = Number.parseInt(row.order_number.slice(prefix.length), 10)
    if (Number.isFinite(sequence) && sequence > maxSequence) {
      maxSequence = sequence
    }
  }
  return `${prefix}${String(maxSequence + 1).padStart(3, '0')}`
}

async function insertDraftOrder(
  admin: SupabaseClient,
  values: {
    totalQuantity: number
    totalAmount: number
    supplierId: string
    recommendation: string
  },
): Promise<GroupOrderRow> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const orderNumber = await generateOrderNumber(admin)
    const { data, error } = await admin
      .from('group_orders')
      .insert({
        order_number: orderNumber,
        status: 'pending_approval',
        total_quantity: values.totalQuantity,
        total_amount: values.totalAmount,
        supplier_id: values.supplierId,
        recommendation: values.recommendation,
      })
      .select('*')
      .single()

    if (!error) return data as GroupOrderRow
    if (error.code === '23505') continue
    throw mapDatabaseError(error, 'Gagal membuat draft group order.')
  }

  throw new AppError(
    409,
    'ORDER_NUMBER_CONFLICT',
    'Gagal membuat nomor group order unik. Silakan coba lagi.',
  )
}

async function cleanupDraftOrder(
  admin: SupabaseClient,
  orderId: string,
  draftedNeedIds: string[] = [],
): Promise<void> {
  if (draftedNeedIds.length) {
    const { error: revertError } = await admin
      .from('purchase_needs')
      .update({ status: 'open', group_order_id: null })
      .in('id', draftedNeedIds)
      .eq('group_order_id', orderId)
    if (revertError) {
      console.error(
        `[orders] cleanup needs failed: ${revertError.code ?? 'UNKNOWN'}`,
      )
    }
  }
  const { error: deleteError } = await admin
    .from('group_orders')
    .delete()
    .eq('id', orderId)
  if (deleteError) {
    console.error(
      `[orders] cleanup order failed: ${deleteError.code ?? 'UNKNOWN'}`,
    )
  }
}

export async function createGroupOrderDraft(
  userClient: SupabaseClient,
  profile: ProfileDto,
  input: CreateGroupOrderBody,
): Promise<GroupOrderDto> {
  const admin = getAdminClient()

  const { data: productData, error: productError } = await userClient
    .from('products')
    .select('*')
    .eq('id', input.productId)
    .maybeSingle()

  if (productError) {
    throw mapDatabaseError(productError, 'Gagal memeriksa produk.')
  }
  if (!productData) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.')
  }
  const product = productData as NeedProductRow

  // collective needs may come from multiple UMKM; service role reads them only
  // after auth, input validation, compatibility checks, and ownership checks.
  const { data: needsData, error: needsError } = await admin
    .from('purchase_needs')
    .select('*')
    .in('id', input.needIds)

  if (needsError) {
    throw mapDatabaseError(needsError, 'Gagal mengambil kebutuhan pembelian.')
  }

  const needs = (needsData ?? []) as PurchaseNeedRow[]
  if (needs.length !== input.needIds.length) {
    throw new AppError(
      404,
      'NEED_NOT_FOUND',
      'Sebagian kebutuhan pembelian tidak ditemukan.',
    )
  }

  for (const need of needs) {
    if (need.status !== 'open') {
      throw new AppError(
        409,
        'NEED_NOT_OPEN',
        `Kebutuhan ${need.id} sudah tidak berstatus open.`,
      )
    }
    if (
      need.product_id !== product.id ||
      !specificationsMatch(need.specification_snapshot, product)
    ) {
      throw new AppError(
        422,
        'NEED_INCOMPATIBLE',
        'Kebutuhan tidak sesuai dengan produk atau spesifikasi yang dipilih.',
      )
    }
  }

  if (
    profile.role !== 'admin' &&
    !needs.some((need) => need.business_id === profile.businessId)
  ) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Sertakan minimal satu kebutuhan milik UMKM Anda.',
    )
  }

  const { data: pricesData, error: pricesError } = await userClient
    .from('supplier_prices')
    .select(
      'id, supplier_id, product_id, min_quantity, max_quantity, unit_price, created_at, updated_at, supplier:suppliers(name)',
    )
    .eq('product_id', product.id)

  if (pricesError) {
    throw mapDatabaseError(pricesError, 'Gagal mengambil harga supplier.')
  }

  const prices: PriceTierInput[] = (
    (pricesData ?? []) as PriceWithSupplierRow[]
  ).map((row) => ({
    supplierId: row.supplier_id,
    supplierName: oneEmbedded(row.supplier)?.name ?? null,
    minQuantity: row.min_quantity,
    maxQuantity: row.max_quantity,
    unitPrice: row.unit_price,
  }))

  const pricing = calculateOrderPricing(
    needs.map((need) => ({
      businessId: need.business_id,
      quantity: need.quantity,
    })),
    prices,
    product.unit,
  )

  const order = await insertDraftOrder(admin, {
    totalQuantity: pricing.totalQuantity,
    totalAmount: pricing.totalAmount,
    supplierId: pricing.supplierId,
    recommendation: pricing.recommendation,
  })

  const { error: itemsError } = await admin.from('group_order_items').insert(
    pricing.items.map((item) => ({
      group_order_id: order.id,
      business_id: item.businessId,
      product_id: product.id,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      subtotal: item.subtotal,
    })),
  )

  if (itemsError) {
    await cleanupDraftOrder(admin, order.id)
    throw mapDatabaseError(itemsError, 'Gagal menyimpan item group order.')
  }

  const { error: approvalsError } = await admin.from('approvals').insert(
    pricing.items.map((item) => ({
      group_order_id: order.id,
      business_id: item.businessId,
      status: 'pending',
    })),
  )

  if (approvalsError) {
    await cleanupDraftOrder(admin, order.id)
    throw mapDatabaseError(approvalsError, 'Gagal membuat persetujuan peserta.')
  }

  const { data: draftedNeeds, error: needsUpdateError } = await admin
    .from('purchase_needs')
    .update({ status: 'drafted', group_order_id: order.id })
    .in('id', input.needIds)
    .eq('status', 'open')
    .select('id')

  if (needsUpdateError) {
    await cleanupDraftOrder(admin, order.id)
    throw mapDatabaseError(
      needsUpdateError,
      'Gagal memperbarui status kebutuhan pembelian.',
    )
  }

  const draftedIds = ((draftedNeeds ?? []) as Array<{ id: string }>).map(
    (row) => row.id,
  )
  if (draftedIds.length !== input.needIds.length) {
    await cleanupDraftOrder(admin, order.id, draftedIds)
    throw new AppError(
      409,
      'NEED_NOT_OPEN',
      'Sebagian kebutuhan sudah diproses oleh draft lain.',
    )
  }

  const [hydrated] = await loadOrdersHydrated(admin, [order.id])
  if (!hydrated) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Draft group order berhasil dibuat tetapi gagal dimuat ulang.',
    )
  }
  return hydrated
}

function mapFinalizeError(error: {
  code?: string | null
  message?: string | null
}): AppError {
  const message = error.message ?? ''

  if (message.includes('GROUP_ORDER_NOT_FOUND')) {
    return new AppError(
      404,
      'GROUP_ORDER_NOT_FOUND',
      'Group order tidak ditemukan.',
    )
  }
  if (message.includes('GROUP_ORDER_NOT_APPROVED')) {
    return new AppError(
      409,
      'GROUP_ORDER_NOT_APPROVED',
      'Group order belum disetujui seluruh peserta.',
    )
  }
  if (message.includes('APPROVALS_INCOMPLETE')) {
    return new AppError(
      409,
      'APPROVALS_INCOMPLETE',
      'Semua peserta harus menyetujui draft sebelum pesanan dapat difinalisasi.',
    )
  }
  if (message.includes('GROUP_ORDER_EMPTY')) {
    return new AppError(
      409,
      'GROUP_ORDER_EMPTY',
      'Group order tidak memiliki item.',
    )
  }
  if (message.includes('GROUP_ORDER_TOTALS_MISMATCH')) {
    return new AppError(
      409,
      'GROUP_ORDER_TOTALS_MISMATCH',
      'Total pesanan tidak konsisten dengan item.',
    )
  }
  return mapDatabaseError(error, 'Gagal memfinalisasi group order.')
}

export async function finalizeGroupOrder(
  userClient: SupabaseClient,
  profile: ProfileDto,
  orderId: string,
): Promise<GroupOrderDto> {
  const admin = getAdminClient()
  await assertOrderAccess(userClient, admin, orderId)

  // Only a participant UMKM may finalize, and the business id comes from the
  // authenticated profile, never from the request body.
  const { data: participantItem, error: participantError } = await userClient
    .from('group_order_items')
    .select('id')
    .eq('group_order_id', orderId)
    .eq('business_id', profile.businessId)
    .limit(1)
    .maybeSingle()

  if (participantError) {
    throw mapDatabaseError(participantError, 'Gagal memeriksa peserta order.')
  }
  if (!participantItem) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Hanya peserta group order yang dapat memfinalisasi pesanan ini.',
    )
  }

  // finalize_group_order is executable by service_role only; it locks the
  // order row and revalidates status, totals, and approvals inside PostgreSQL.
  const { error: finalizeError } = await admin.rpc('finalize_group_order', {
    order_id: orderId,
  })

  if (finalizeError) {
    throw mapFinalizeError(finalizeError)
  }

  const [order] = await loadOrdersHydrated(admin, [orderId])
  if (!order) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Pesanan berhasil difinalisasi tetapi gagal dimuat ulang.',
    )
  }
  return order
}
