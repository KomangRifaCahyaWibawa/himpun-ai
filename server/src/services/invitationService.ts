import type { SupabaseClient } from '@supabase/supabase-js'
import { getAdminClient } from '../config/supabase.js'
import type {
  BusinessRow,
  GroupOrderInvitationRow,
  GroupOrderStatus,
  InvitationStatus,
  ProductRow,
  SupplierPriceRow,
  UserRow,
} from '../types/index.js'
import type {
  AcceptInvitationBody,
  CreateInvitationBody,
  InvitationCandidateQuery,
} from '../types/schemas.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import type { GroupOrderDto, ProfileDto } from '../utils/mappers.js'
import {
  getGroupOrder,
  loadOrdersHydrated,
} from './orderService.js'
import {
  calculateOrderPricing,
  type PriceTierInput,
} from './pricingService.js'

export interface InvitationCandidateDto {
  id: string
  name: string
  businessType: string
}

export interface InvitationDto {
  id: string
  groupOrderId: string
  orderNumber: string
  status: InvitationStatus
  message: string | null
  acceptedQuantity: number | null
  inviterBusinessId: string
  inviterBusinessName: string | null
  inviterUserName: string | null
  inviteeBusinessId: string
  inviteeBusinessName: string | null
  productId: string | null
  productName: string | null
  productUnit: string | null
  supplierId: string
  supplierName: string | null
  draftVersion: number
  groupOrderStatus: GroupOrderStatus
  totalQuantity: number
  totalAmount: number
  unitPrice: number | null
  respondedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface InvitationAcceptResultDto {
  invitation: InvitationDto
  order: GroupOrderDto
}

interface PriceWithSupplierRow extends SupplierPriceRow {
  supplier?:
    | { name?: string | null }
    | Array<{ name?: string | null }>
    | null
}

function oneEmbedded<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

async function loadInvitationOrThrow(
  admin: SupabaseClient,
  invitationId: string,
): Promise<GroupOrderInvitationRow> {
  const { data, error } = await admin
    .from('group_order_invitations')
    .select('*')
    .eq('id', invitationId)
    .maybeSingle()

  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil data undangan.')
  }
  if (!data) {
    throw new AppError(
      404,
      'INVITATION_NOT_FOUND',
      'Undangan tidak ditemukan.',
    )
  }
  return data as GroupOrderInvitationRow
}

async function hydrateInvitations(
  admin: SupabaseClient,
  rows: GroupOrderInvitationRow[],
): Promise<InvitationDto[]> {
  if (!rows.length) return []

  const orderIds = [...new Set(rows.map((row) => row.group_order_id))]
  const businessIds = [
    ...new Set(
      rows.flatMap((row) => [
        row.inviter_business_id,
        row.invitee_business_id,
      ]),
    ),
  ]
  const userIds = [...new Set(rows.map((row) => row.inviter_user_id))]

  const [orders, businessesResult, usersResult] = await Promise.all([
    loadOrdersHydrated(admin, orderIds),
    admin.from('businesses').select('id, name').in('id', businessIds),
    admin.from('users').select('id, full_name').in('id', userIds),
  ])

  if (businessesResult.error) {
    throw mapDatabaseError(
      businessesResult.error,
      'Gagal mengambil data UMKM undangan.',
    )
  }
  if (usersResult.error) {
    throw mapDatabaseError(
      usersResult.error,
      'Gagal mengambil data pengundang.',
    )
  }

  const ordersById = new Map(orders.map((order) => [order.id, order]))
  const businessNameById = new Map(
    ((businessesResult.data ?? []) as Array<Pick<BusinessRow, 'id' | 'name'>>).map(
      (business) => [business.id, business.name],
    ),
  )
  const userNameById = new Map(
    ((usersResult.data ?? []) as Array<Pick<UserRow, 'id' | 'full_name'>>).map(
      (user) => [user.id, user.full_name],
    ),
  )

  return rows.map((row) => {
    const order = ordersById.get(row.group_order_id)
    if (!order) {
      throw new AppError(
        500,
        'DATABASE_ERROR',
        'Group order untuk undangan ini tidak ditemukan.',
      )
    }
    const firstItem = order.items[0]

    return {
      id: row.id,
      groupOrderId: row.group_order_id,
      orderNumber: order.orderNumber,
      status: row.status,
      message: row.message,
      acceptedQuantity: row.accepted_quantity,
      inviterBusinessId: row.inviter_business_id,
      inviterBusinessName:
        businessNameById.get(row.inviter_business_id) ?? null,
      inviterUserName: userNameById.get(row.inviter_user_id) ?? null,
      inviteeBusinessId: row.invitee_business_id,
      inviteeBusinessName:
        businessNameById.get(row.invitee_business_id) ?? null,
      productId: order.productId ?? firstItem?.productId ?? null,
      productName: firstItem?.productName ?? null,
      productUnit: firstItem?.unit ?? null,
      supplierId: order.supplierId,
      supplierName: order.supplier?.name ?? null,
      draftVersion: order.draftVersion,
      groupOrderStatus: order.status,
      totalQuantity: order.totalQuantity,
      totalAmount: order.totalAmount,
      unitPrice: firstItem?.unitPrice ?? null,
      respondedAt: row.responded_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  })
}

async function getOrderForActiveParticipant(
  userClient: SupabaseClient,
  profile: ProfileDto,
  orderId: string,
): Promise<GroupOrderDto> {
  const order = await getGroupOrder(userClient, orderId)
  if (!order.items.some((item) => item.businessId === profile.businessId)) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Hanya peserta aktif group order yang dapat mengelola undangan.',
    )
  }
  return order
}

export async function listInvitationCandidates(
  userClient: SupabaseClient,
  profile: ProfileDto,
  orderId: string,
  query: InvitationCandidateQuery,
): Promise<InvitationCandidateDto[]> {
  const order = await getOrderForActiveParticipant(
    userClient,
    profile,
    orderId,
  )
  if (order.status === 'finalized') {
    throw new AppError(
      409,
      'ORDER_ALREADY_FINALIZED',
      'Group order sudah difinalisasi dan tidak dapat diundang lagi.',
    )
  }

  const admin = getAdminClient()
  const [businessesResult, pendingResult] = await Promise.all([
    admin
      .from('businesses')
      .select('id, name, business_type')
      .order('name', { ascending: true }),
    admin
      .from('group_order_invitations')
      .select('invitee_business_id')
      .eq('group_order_id', orderId)
      .eq('status', 'pending'),
  ])

  if (businessesResult.error) {
    throw mapDatabaseError(businessesResult.error, 'Gagal mengambil data UMKM.')
  }
  if (pendingResult.error) {
    throw mapDatabaseError(
      pendingResult.error,
      'Gagal memeriksa undangan yang sudah dikirim.',
    )
  }

  const excludedBusinessIds = new Set<string>([
    profile.businessId,
    ...order.items.map((item) => item.businessId),
    ...((pendingResult.data ?? []) as Array<{
      invitee_business_id: string
    }>).map((row) => row.invitee_business_id),
  ])
  const term = query.search?.trim().toLowerCase() ?? ''

  return ((businessesResult.data ?? []) as Array<
    Pick<BusinessRow, 'id' | 'name' | 'business_type'>
  >)
    .filter((business) => !excludedBusinessIds.has(business.id))
    .filter((business) => {
      if (!term) return true
      return (
        business.name.toLowerCase().includes(term) ||
        business.business_type.toLowerCase().includes(term)
      )
    })
    .slice(0, 20)
    .map((business) => ({
      id: business.id,
      name: business.name,
      businessType: business.business_type,
    }))
}

export async function listOrderInvitations(
  userClient: SupabaseClient,
  profile: ProfileDto,
  orderId: string,
): Promise<InvitationDto[]> {
  await getOrderForActiveParticipant(userClient, profile, orderId)

  const admin = getAdminClient()
  const { data, error } = await admin
    .from('group_order_invitations')
    .select('*')
    .eq('group_order_id', orderId)
    .order('created_at', { ascending: false })

  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil data undangan.')
  }
  return hydrateInvitations(admin, (data ?? []) as GroupOrderInvitationRow[])
}

export async function createInvitation(
  userClient: SupabaseClient,
  profile: ProfileDto,
  orderId: string,
  input: CreateInvitationBody,
): Promise<InvitationDto> {
  const order = await getOrderForActiveParticipant(
    userClient,
    profile,
    orderId,
  )
  if (order.status === 'finalized') {
    throw new AppError(
      409,
      'ORDER_ALREADY_FINALIZED',
      'Group order sudah difinalisasi dan tidak dapat diundang lagi.',
    )
  }
  if (input.inviteeBusinessId === profile.businessId) {
    throw new AppError(
      409,
      'SELF_INVITATION',
      'Anda tidak dapat mengundang UMKM sendiri.',
    )
  }
  if (
    order.items.some((item) => item.businessId === input.inviteeBusinessId)
  ) {
    throw new AppError(
      409,
      'ALREADY_PARTICIPANT',
      'UMKM tersebut sudah menjadi peserta group order ini.',
    )
  }

  const admin = getAdminClient()
  const { data: target, error: targetError } = await admin
    .from('businesses')
    .select('id')
    .eq('id', input.inviteeBusinessId)
    .maybeSingle()

  if (targetError) {
    throw mapDatabaseError(targetError, 'Gagal memeriksa UMKM tujuan.')
  }
  if (!target) {
    throw new AppError(404, 'BUSINESS_NOT_FOUND', 'UMKM tujuan tidak ditemukan.')
  }

  const { data: existingPending, error: pendingError } = await admin
    .from('group_order_invitations')
    .select('id')
    .eq('group_order_id', orderId)
    .eq('invitee_business_id', input.inviteeBusinessId)
    .eq('status', 'pending')
    .maybeSingle()

  if (pendingError) {
    throw mapDatabaseError(
      pendingError,
      'Gagal memeriksa undangan yang sudah dikirim.',
    )
  }
  if (existingPending) {
    throw new AppError(
      409,
      'INVITATION_ALREADY_PENDING',
      'Undangan untuk UMKM ini masih menunggu respons.',
    )
  }

  const message = input.message?.trim() ? input.message.trim() : null
  const { data: created, error: createError } = await admin
    .from('group_order_invitations')
    .insert({
      group_order_id: orderId,
      inviter_business_id: profile.businessId,
      inviter_user_id: profile.id,
      invitee_business_id: input.inviteeBusinessId,
      status: 'pending',
      message,
    })
    .select('*')
    .single()

  if (createError) {
    if (createError.code === '23505') {
      throw new AppError(
        409,
        'INVITATION_ALREADY_PENDING',
        'Undangan untuk UMKM ini masih menunggu respons.',
      )
    }
    throw mapDatabaseError(createError, 'Gagal membuat undangan.')
  }

  const [invitation] = await hydrateInvitations(admin, [
    created as GroupOrderInvitationRow,
  ])
  return invitation
}

export async function listIncomingInvitations(
  profile: ProfileDto,
): Promise<InvitationDto[]> {
  const admin = getAdminClient()
  const { data, error } = await admin
    .from('group_order_invitations')
    .select('*')
    .eq('invitee_business_id', profile.businessId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil undangan masuk.')
  }
  return hydrateInvitations(admin, (data ?? []) as GroupOrderInvitationRow[])
}

function mapAcceptInvitationError(error: {
  code?: string | null
  message?: string | null
}): AppError {
  const message = error.message ?? ''

  if (message.includes('INVITATION_NOT_FOUND')) {
    return new AppError(
      404,
      'INVITATION_NOT_FOUND',
      'Undangan tidak ditemukan.',
    )
  }
  if (message.includes('GROUP_ORDER_NOT_FOUND')) {
    return new AppError(
      404,
      'GROUP_ORDER_NOT_FOUND',
      'Group order tidak ditemukan.',
    )
  }
  if (message.includes('INVITATION_FORBIDDEN')) {
    return new AppError(
      403,
      'FORBIDDEN',
      'Undangan ini ditujukan untuk UMKM lain.',
    )
  }
  if (message.includes('INVITATION_NOT_PENDING')) {
    return new AppError(
      409,
      'INVITATION_NOT_PENDING',
      'Undangan ini sudah tidak berstatus pending.',
    )
  }
  if (message.includes('ORDER_ALREADY_FINALIZED')) {
    return new AppError(
      409,
      'ORDER_ALREADY_FINALIZED',
      'Group order sudah difinalisasi dan tidak dapat menerima peserta baru.',
    )
  }
  if (message.includes('INVITATION_STALE_VERSION')) {
    return new AppError(
      409,
      'INVITATION_STALE_VERSION',
      'Draft group order sudah berubah. Muat ulang undangan terbaru.',
    )
  }
  if (message.includes('ALREADY_PARTICIPANT')) {
    return new AppError(
      409,
      'ALREADY_PARTICIPANT',
      'UMKM Anda sudah menjadi peserta group order ini.',
    )
  }
  if (message.includes('GROUP_ORDER_EMPTY')) {
    return new AppError(
      409,
      'GROUP_ORDER_EMPTY',
      'Group order tidak memiliki item untuk dihitung ulang.',
    )
  }
  if (message.includes('PRODUCT_NOT_FOUND')) {
    return new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.')
  }
  if (message.includes('SUPPLIER_NOT_FOUND')) {
    return new AppError(404, 'SUPPLIER_NOT_FOUND', 'Supplier tidak ditemukan.')
  }
  if (message.includes('INVALID_INVITATION')) {
    return new AppError(
      422,
      'INVALID_INVITATION',
      'Data penerimaan undangan tidak valid atau harga/jumlah tidak sesuai perhitungan backend.',
    )
  }
  return mapDatabaseError(error, 'Gagal menerima undangan.')
}

export async function acceptInvitation(
  profile: ProfileDto,
  invitationId: string,
  input: AcceptInvitationBody,
): Promise<InvitationAcceptResultDto> {
  if (
    !Number.isInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > 1_000_000
  ) {
    throw new AppError(
      400,
      'INVALID_DATA',
      'Jumlah kebutuhan harus bilangan bulat antara 1 dan 1.000.000.',
    )
  }

  const admin = getAdminClient()
  const invitation = await loadInvitationOrThrow(admin, invitationId)

  if (invitation.invitee_business_id !== profile.businessId) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Undangan ini ditujukan untuk UMKM lain.',
    )
  }
  if (invitation.status !== 'pending') {
    throw new AppError(
      409,
      'INVITATION_NOT_PENDING',
      'Undangan ini sudah tidak berstatus pending.',
    )
  }

  const [order] = await loadOrdersHydrated(admin, [invitation.group_order_id])
  if (!order) {
    throw new AppError(
      404,
      'GROUP_ORDER_NOT_FOUND',
      'Group order tidak ditemukan.',
    )
  }
  if (order.status === 'finalized') {
    throw new AppError(
      409,
      'ORDER_ALREADY_FINALIZED',
      'Group order sudah difinalisasi dan tidak dapat menerima peserta baru.',
    )
  }
  if (order.items.some((item) => item.businessId === profile.businessId)) {
    throw new AppError(
      409,
      'ALREADY_PARTICIPANT',
      'UMKM Anda sudah menjadi peserta group order ini.',
    )
  }
  if (!order.productId) {
    throw new AppError(
      409,
      'GROUP_ORDER_EMPTY',
      'Group order tidak memiliki item untuk dihitung ulang.',
    )
  }

  const { data: productData, error: productError } = await admin
    .from('products')
    .select('*')
    .eq('id', order.productId)
    .maybeSingle()

  if (productError) {
    throw mapDatabaseError(productError, 'Gagal memeriksa produk.')
  }
  if (!productData) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.')
  }
  const product = productData as ProductRow

  const { data: pricesData, error: pricesError } = await admin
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
    [
      ...order.items.map((item) => ({
        businessId: item.businessId,
        quantity: item.quantity,
      })),
      { businessId: profile.businessId, quantity: input.quantity },
    ],
    prices,
    product.unit,
  )

  const { data, error } = await admin.rpc('accept_group_order_invitation', {
    p_invitation_id: invitation.id,
    p_actor_user_id: profile.id,
    p_expected_draft_version: order.draftVersion,
    p_supplier_id: pricing.supplierId,
    p_product_id: product.id,
    p_total_quantity: pricing.totalQuantity,
    p_total_amount: pricing.totalAmount,
    p_recommendation: pricing.recommendation,
    p_items: pricing.items.map((item) => ({
      businessId: item.businessId,
      productId: product.id,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
    })),
  })

  if (error) {
    throw mapAcceptInvitationError(error)
  }

  const result = (Array.isArray(data) ? data[0] : data) as
    | { invitation?: { id?: string }; order?: { id?: string } }
    | null
  if (!result?.invitation?.id || !result?.order?.id) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan tersimpan tetapi respons database tidak valid.',
    )
  }

  const updatedInvitation = await loadInvitationOrThrow(admin, invitation.id)
  const [hydratedInvitation] = await hydrateInvitations(admin, [
    updatedInvitation,
  ])
  const [hydratedOrder] = await loadOrdersHydrated(admin, [
    invitation.group_order_id,
  ])
  if (!hydratedInvitation || !hydratedOrder) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan diterima tetapi data gagal dimuat ulang.',
    )
  }

  return { invitation: hydratedInvitation, order: hydratedOrder }
}

export async function declineInvitation(
  profile: ProfileDto,
  invitationId: string,
): Promise<InvitationDto> {
  const admin = getAdminClient()
  const invitation = await loadInvitationOrThrow(admin, invitationId)

  if (invitation.invitee_business_id !== profile.businessId) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Undangan ini ditujukan untuk UMKM lain.',
    )
  }
  if (invitation.status !== 'pending') {
    throw new AppError(
      409,
      'INVITATION_NOT_PENDING',
      'Undangan ini sudah tidak berstatus pending.',
    )
  }

  const { data, error } = await admin
    .from('group_order_invitations')
    .update({
      status: 'declined',
      responded_by_user_id: profile.id,
      responded_at: new Date().toISOString(),
    })
    .eq('id', invitationId)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle()

  if (error) {
    throw mapDatabaseError(error, 'Gagal menolak undangan.')
  }
  if (!data) {
    throw new AppError(
      409,
      'INVITATION_NOT_PENDING',
      'Undangan ini sudah tidak berstatus pending.',
    )
  }

  const [updated] = await hydrateInvitations(admin, [
    data as GroupOrderInvitationRow,
  ])
  return updated
}

export async function cancelInvitation(
  profile: ProfileDto,
  invitationId: string,
): Promise<InvitationDto> {
  const admin = getAdminClient()
  const invitation = await loadInvitationOrThrow(admin, invitationId)

  const { data: participantItem, error: participantError } = await admin
    .from('group_order_items')
    .select('id')
    .eq('group_order_id', invitation.group_order_id)
    .eq('business_id', profile.businessId)
    .maybeSingle()

  if (participantError) {
    throw mapDatabaseError(
      participantError,
      'Gagal memeriksa keanggotaan group order.',
    )
  }
  if (!participantItem) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Hanya peserta aktif group order yang dapat membatalkan undangan.',
    )
  }
  if (invitation.status !== 'pending') {
    throw new AppError(
      409,
      'INVITATION_NOT_PENDING',
      'Undangan ini sudah tidak berstatus pending.',
    )
  }

  const { data, error } = await admin
    .from('group_order_invitations')
    .update({
      status: 'cancelled',
      responded_by_user_id: profile.id,
      responded_at: new Date().toISOString(),
    })
    .eq('id', invitationId)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle()

  if (error) {
    throw mapDatabaseError(error, 'Gagal membatalkan undangan.')
  }
  if (!data) {
    throw new AppError(
      409,
      'INVITATION_NOT_PENDING',
      'Undangan ini sudah tidak berstatus pending.',
    )
  }

  const [updated] = await hydrateInvitations(admin, [
    data as GroupOrderInvitationRow,
  ])
  return updated
}
