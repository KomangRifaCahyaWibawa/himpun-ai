import { createHash, randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { env } from '../config/env.js'
import { getAdminClient } from '../config/supabase.js'
import type {
  AuthUser,
  BusinessRow,
  GroupOrderInvitationRow,
  GroupOrderStatus,
  InvitationMode,
  InvitationStatus,
  UserRow,
} from '../types/index.js'
import type {
  AcceptInvitationBody,
  CreateInvitationBody,
  DeclineInvitationBody,
} from '../types/schemas.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import type { GroupOrderDto, ProfileDto } from '../utils/mappers.js'
import { loadOrdersHydrated } from './orderService.js'

const INVITATION_COLUMNS =
  'id, group_order_id, inviter_business_id, inviter_user_id, invitee_business_id, mode, invitee_email, status, message, accepted_quantity, decline_reason, responded_by_user_id, responded_at, expires_at, created_at, updated_at'

type SafeInvitationRow = Omit<GroupOrderInvitationRow, 'token_hash'>

export interface InvitationDto {
  id: string
  groupOrderId: string
  orderNumber: string
  mode: InvitationMode
  status: InvitationStatus
  message: string | null
  acceptedQuantity: number | null
  declineReason: string | null
  inviterBusinessId: string
  inviterBusinessName: string | null
  inviterUserName: string | null
  inviteeBusinessId: string | null
  inviteeBusinessName: string | null
  inviteeEmail: string | null
  productId: string | null
  productName: string | null
  productUnit: string | null
  groupOrderStatus: GroupOrderStatus
  expiresAt: string
  respondedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface InvitationAcceptResultDto {
  invitation: InvitationDto
  order: GroupOrderDto
}

export interface CreateInvitationResultDto {
  invitation: InvitationDto
  inviteUrl?: string
  token?: string
}

export type InvitationLinkStatus = 'valid' | 'expired' | 'used' | 'cancelled'
export type InvitationLinkReason =
  | 'order_finalized'
  | 'self'
  | 'already_participant'

export interface InvitationLinkPreviewInvitationDto {
  orderNumber: string
  productName: string | null
  productUnit: string | null
  inviterBusinessName: string | null
  expiresAt: string
}

export interface InvitationLinkPreviewDto {
  status: InvitationLinkStatus
  canRespond: boolean
  requiresLogin?: boolean
  requiresProfile?: boolean
  reason?: InvitationLinkReason
  invitation?: InvitationLinkPreviewInvitationDto
}

interface RpcLikeError {
  code?: string | null
  message?: string | null
  details?: string | null
  detail?: string | null
  hint?: string | null
}

function parseRpcResult<T>(value: unknown): T | null {
  if (Array.isArray(value)) {
    const first = value[0]
    if (typeof first === 'string') {
      try {
        return JSON.parse(first) as T
      } catch {
        return null
      }
    }
    return (first ?? null) as T | null
  }
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T
    } catch {
      return null
    }
  }
  return (value ?? null) as T | null
}

export function hashInvitationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function normalizeMessage(message: string | null | undefined): string | null {
  const trimmed = message?.trim() ?? ''
  if (!trimmed) return null
  if (trimmed.length > 500) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Pesan undangan maksimal 500 karakter.',
    )
  }
  return trimmed
}

function validateQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000) {
    throw new AppError(
      422,
      'INVALID_QUANTITY',
      'Jumlah kebutuhan harus bilangan bulat antara 1 dan 1.000.000.',
    )
  }
}

function normalizeDeclineReason(reason: string | null | undefined): string | null {
  const trimmed = reason?.trim() ?? ''
  if (!trimmed) return null
  if (trimmed.length > 500) {
    throw new AppError(
      422,
      'INVALID_DECLINE_REASON',
      'Alasan penolakan maksimal 500 karakter.',
    )
  }
  return trimmed
}

function mapInvitationError(
  error: RpcLikeError,
  fallbackMessage = 'Gagal memproses undangan.',
): AppError {
  const message = error.message ?? ''

  if (message.includes('EMAIL_NOT_REGISTERED')) {
    return new AppError(
      404,
      'EMAIL_NOT_REGISTERED',
      'Email belum terdaftar sebagai akun UMKM Himpun.',
    )
  }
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
  if (message.includes('PRODUCT_NOT_FOUND')) {
    return new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.')
  }
  if (message.includes('SUPPLIER_NOT_FOUND')) {
    return new AppError(404, 'SUPPLIER_NOT_FOUND', 'Supplier tidak ditemukan.')
  }
  if (message.includes('SELF_INVITATION_FORBIDDEN') || message.includes('INVITATION_FORBIDDEN')) {
    return new AppError(
      403,
      'FORBIDDEN',
      'Anda tidak berwenang merespons undangan ini.',
    )
  }
  if (message.includes('FORBIDDEN') || error.code === '42501') {
    return new AppError(
      403,
      'FORBIDDEN',
      'Hanya peserta aktif group order yang dapat melakukan aksi ini.',
    )
  }
  if (message.includes('SELF_INVITATION')) {
    return new AppError(
      409,
      'SELF_INVITATION',
      'Anda tidak dapat mengundang UMKM sendiri.',
    )
  }
  if (message.includes('ALREADY_PARTICIPANT')) {
    return new AppError(
      409,
      'ALREADY_PARTICIPANT',
      'UMKM tersebut sudah menjadi peserta aktif group order ini.',
    )
  }
  if (message.includes('INVITATION_ALREADY_PENDING')) {
    return new AppError(
      409,
      'INVITATION_ALREADY_PENDING',
      'Undangan untuk UMKM ini masih menunggu respons.',
    )
  }
  if (message.includes('INVITATION_NOT_PENDING')) {
    return new AppError(
      409,
      'INVITATION_NOT_PENDING',
      'Undangan ini sudah tidak menunggu respons.',
    )
  }
  if (message.includes('ORDER_ALREADY_FINALIZED')) {
    return new AppError(
      409,
      'ORDER_ALREADY_FINALIZED',
      'Group order sudah difinalisasi dan tidak dapat diubah.',
    )
  }
  if (message.includes('INVITATION_MODE_MISMATCH')) {
    return new AppError(
      409,
      'INVITATION_MODE_MISMATCH',
      'Cara mengakses undangan ini tidak sesuai.',
    )
  }
  if (message.includes('INVITATION_EXPIRED')) {
    return new AppError(
      410,
      'INVITATION_EXPIRED',
      'Undangan ini sudah kedaluwarsa. Minta undangan baru kepada pengundang.',
    )
  }
  if (message.includes('INVALID_QUANTITY')) {
    return new AppError(
      422,
      'INVALID_QUANTITY',
      'Jumlah kebutuhan harus bilangan bulat antara 1 dan 1.000.000.',
    )
  }
  if (message.includes('INVALID_DECLINE_REASON')) {
    return new AppError(
      422,
      'INVALID_DECLINE_REASON',
      'Alasan penolakan maksimal 500 karakter.',
    )
  }
  if (message.includes('GROUP_ORDER_EMPTY')) {
    return new AppError(
      409,
      'GROUP_ORDER_EMPTY',
      'Group order tidak memiliki item untuk dihitung ulang.',
    )
  }
  if (message.includes('GROUP_ORDER_MIXED_PRODUCTS')) {
    return new AppError(
      409,
      'GROUP_ORDER_MIXED_PRODUCTS',
      'Group order memiliki lebih dari satu produk dan tidak dapat dihitung ulang otomatis.',
    )
  }
  if (message.includes('SUPPLIER_CONTACT_REQUIRED')) {
    return new AppError(
      422,
      'SUPPLIER_CONTACT_REQUIRED',
      'Jumlah total melebihi tier harga tertinggi yang tersedia. Silakan hubungi supplier untuk negosiasi harga langsung.',
    )
  }
  if (message.includes('MINIMUM_QUANTITY_NOT_MET')) {
    return new AppError(
      422,
      'MINIMUM_QUANTITY_NOT_MET',
      'Jumlah total berada di bawah minimum tier harga yang tersedia. Tambah jumlah pesanan atau hubungi pengundang.',
    )
  }
  if (message.includes('PRICE_UNAVAILABLE')) {
    return new AppError(
      422,
      'PRICE_UNAVAILABLE',
      'Data tier harga supplier untuk produk ini belum tersedia.',
    )
  }
  if (message.includes('ORDER_TOTAL_TOO_LARGE')) {
    return new AppError(
      422,
      'ORDER_TOTAL_TOO_LARGE',
      'Total jumlah atau nilai pesanan melebihi batas yang didukung.',
    )
  }
  if (message.includes('INVALID_INVITATION')) {
    return new AppError(
      422,
      'INVALID_INVITATION',
      'Data undangan tidak valid.',
    )
  }
  return mapDatabaseError(error, fallbackMessage)
}

function effectiveInvitationStatus(
  row: Pick<SafeInvitationRow, 'status' | 'expires_at'>,
): InvitationStatus {
  if (
    row.status === 'pending' &&
    new Date(row.expires_at).getTime() <= Date.now()
  ) {
    return 'expired'
  }
  return row.status
}

function linkStatusForRow(
  row: Pick<SafeInvitationRow, 'status' | 'expires_at'>,
): InvitationLinkStatus {
  if (row.status === 'accepted' || row.status === 'declined') return 'used'
  if (row.status === 'cancelled') return 'cancelled'
  if (new Date(row.expires_at).getTime() <= Date.now()) return 'expired'
  return 'valid'
}

async function loadInvitationOrThrow(
  admin: SupabaseClient,
  invitationId: string,
): Promise<SafeInvitationRow> {
  const { data, error } = await admin
    .from('group_order_invitations')
    .select(INVITATION_COLUMNS)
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
  return data as SafeInvitationRow
}

async function hydrateInvitations(
  admin: SupabaseClient,
  rows: SafeInvitationRow[],
): Promise<InvitationDto[]> {
  if (!rows.length) return []

  const orderIds = [...new Set(rows.map((row) => row.group_order_id))]
  const businessIds = [
    ...new Set(
      rows.flatMap((row) =>
        row.invitee_business_id
          ? [row.inviter_business_id, row.invitee_business_id]
          : [row.inviter_business_id],
      ),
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
      mode: row.mode,
      status: effectiveInvitationStatus(row),
      message: row.message,
      acceptedQuantity: row.accepted_quantity,
      declineReason: row.decline_reason,
      inviterBusinessId: row.inviter_business_id,
      inviterBusinessName:
        businessNameById.get(row.inviter_business_id) ?? null,
      inviterUserName: userNameById.get(row.inviter_user_id) ?? null,
      inviteeBusinessId: row.invitee_business_id,
      inviteeBusinessName: row.invitee_business_id
        ? (businessNameById.get(row.invitee_business_id) ?? null)
        : null,
      inviteeEmail: row.invitee_email,
      productId: order.productId ?? firstItem?.productId ?? null,
      productName: firstItem?.productName ?? null,
      productUnit: firstItem?.unit ?? null,
      groupOrderStatus: order.status,
      expiresAt: row.expires_at,
      respondedAt: row.responded_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  })
}

async function loadAcceptResult(
  admin: SupabaseClient,
  invitationId: string,
): Promise<InvitationAcceptResultDto> {
  const row = await loadInvitationOrThrow(admin, invitationId)
  const [invitation] = await hydrateInvitations(admin, [row])
  const [order] = await loadOrdersHydrated(admin, [row.group_order_id])

  if (!invitation || !order) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan diterima tetapi data gagal dimuat ulang.',
    )
  }
  return { invitation, order }
}

async function reloadInvitation(
  admin: SupabaseClient,
  invitationId: string,
): Promise<InvitationDto> {
  const row = await loadInvitationOrThrow(admin, invitationId)
  const [invitation] = await hydrateInvitations(admin, [row])
  if (!invitation) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan tersimpan tetapi data gagal dimuat ulang.',
    )
  }
  return invitation
}

export async function listIncomingInvitations(
  profile: ProfileDto,
): Promise<InvitationDto[]> {
  const admin = getAdminClient()
  const { data, error } = await admin
    .from('group_order_invitations')
    .select(INVITATION_COLUMNS)
    .eq('invitee_business_id', profile.businessId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })

  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil undangan masuk.')
  }
  return hydrateInvitations(admin, (data ?? []) as SafeInvitationRow[])
}

export async function listOutgoingInvitations(
  profile: ProfileDto,
): Promise<InvitationDto[]> {
  const admin = getAdminClient()
  const { data, error } = await admin
    .from('group_order_invitations')
    .select(INVITATION_COLUMNS)
    .eq('inviter_business_id', profile.businessId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })

  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil undangan keluar.')
  }
  return hydrateInvitations(admin, (data ?? []) as SafeInvitationRow[])
}

export async function createInvitation(
  profile: ProfileDto,
  input: CreateInvitationBody,
): Promise<CreateInvitationResultDto> {
  if (!input.groupOrderId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Group order wajib dipilih.')
  }

  const message = normalizeMessage(input.message)
  let email: string | null = null
  let rawToken: string | null = null
  let tokenHash: string | null = null

  if (input.mode === 'email') {
    email = input.email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Format email undangan tidak valid.',
      )
    }
  } else if (input.mode === 'link') {
    rawToken = randomBytes(32).toString('base64url')
    tokenHash = hashInvitationToken(rawToken)
  } else {
    throw new AppError(400, 'VALIDATION_ERROR', 'Mode undangan tidak valid.')
  }

  const admin = getAdminClient()
  const { data, error } = await admin.rpc('create_group_order_invitation', {
    p_order_id: input.groupOrderId,
    p_actor_user_id: profile.id,
    p_mode: input.mode,
    p_invitee_email: email,
    p_token_hash: tokenHash,
    p_message: message,
  })

  if (error) {
    throw mapInvitationError(error, 'Gagal membuat undangan.')
  }

  const result = parseRpcResult<{ invitation?: { id?: string } }>(data)
  if (!result?.invitation?.id) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan dibuat tetapi respons database tidak valid.',
    )
  }

  const row = await loadInvitationOrThrow(admin, result.invitation.id)
  const [invitation] = await hydrateInvitations(admin, [row])
  if (!invitation) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan dibuat tetapi data gagal dimuat ulang.',
    )
  }

  if (input.mode === 'link' && rawToken) {
    const baseUrl = env.clientOrigin.replace(/\/+$/, '')
    return {
      invitation,
      inviteUrl: `${baseUrl}/invite/${encodeURIComponent(rawToken)}`,
      token: rawToken,
    }
  }
  return { invitation }
}

export async function acceptInvitation(
  profile: ProfileDto,
  invitationId: string,
  input: AcceptInvitationBody,
): Promise<InvitationAcceptResultDto> {
  validateQuantity(input.quantity)
  const admin = getAdminClient()
  const { data, error } = await admin.rpc('accept_group_order_invitation', {
    p_invitation_id: invitationId,
    p_actor_user_id: profile.id,
    p_quantity: input.quantity,
  })

  if (error) {
    throw mapInvitationError(error, 'Gagal menerima undangan.')
  }
  const result = parseRpcResult<{ invitation?: { id?: string } }>(data)
  if (!result?.invitation?.id) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan diterima tetapi respons database tidak valid.',
    )
  }
  return loadAcceptResult(admin, result.invitation.id)
}

export async function acceptInvitationByToken(
  profile: ProfileDto,
  token: string,
  input: AcceptInvitationBody,
): Promise<InvitationAcceptResultDto> {
  validateQuantity(input.quantity)
  const admin = getAdminClient()
  const tokenHash = hashInvitationToken(token.trim())
  const { data, error } = await admin.rpc(
    'accept_group_order_invitation_by_token',
    {
      p_token_hash: tokenHash,
      p_actor_user_id: profile.id,
      p_quantity: input.quantity,
    },
  )

  if (error) {
    throw mapInvitationError(error, 'Gagal menerima undangan.')
  }
  const result = parseRpcResult<{ invitation?: { id?: string } }>(data)
  if (!result?.invitation?.id) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan diterima tetapi respons database tidak valid.',
    )
  }
  return loadAcceptResult(admin, result.invitation.id)
}

export async function declineInvitation(
  profile: ProfileDto,
  invitationId: string,
  input: DeclineInvitationBody = {},
): Promise<InvitationDto> {
  const reason = normalizeDeclineReason(input.reason)
  const admin = getAdminClient()
  const { data, error } = await admin.rpc('decline_group_order_invitation', {
    p_invitation_id: invitationId,
    p_actor_user_id: profile.id,
    p_reason: reason,
  })

  if (error) {
    throw mapInvitationError(error, 'Gagal menolak undangan.')
  }
  const result = parseRpcResult<{ invitation?: { id?: string } }>(data)
  if (!result?.invitation?.id) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan ditolak tetapi respons database tidak valid.',
    )
  }
  return reloadInvitation(admin, result.invitation.id)
}

export async function declineInvitationByToken(
  profile: ProfileDto,
  token: string,
  input: DeclineInvitationBody = {},
): Promise<InvitationDto> {
  const reason = normalizeDeclineReason(input.reason)
  const admin = getAdminClient()
  const tokenHash = hashInvitationToken(token.trim())
  const { data, error } = await admin.rpc(
    'decline_group_order_invitation_by_token',
    {
      p_token_hash: tokenHash,
      p_actor_user_id: profile.id,
      p_reason: reason,
    },
  )

  if (error) {
    throw mapInvitationError(error, 'Gagal menolak undangan.')
  }
  const result = parseRpcResult<{ invitation?: { id?: string } }>(data)
  if (!result?.invitation?.id) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan ditolak tetapi respons database tidak valid.',
    )
  }
  return reloadInvitation(admin, result.invitation.id)
}

export async function cancelInvitation(
  profile: ProfileDto,
  invitationId: string,
): Promise<InvitationDto> {
  const admin = getAdminClient()
  const { data, error } = await admin.rpc('cancel_group_order_invitation', {
    p_invitation_id: invitationId,
    p_actor_user_id: profile.id,
  })

  if (error) {
    throw mapInvitationError(error, 'Gagal membatalkan undangan.')
  }
  const result = parseRpcResult<{ invitation?: { id?: string } }>(data)
  if (!result?.invitation?.id) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Undangan dibatalkan tetapi respons database tidak valid.',
    )
  }
  return reloadInvitation(admin, result.invitation.id)
}

export async function previewInvitationLink(
  token: string,
  authUser: AuthUser | null,
  profile?: ProfileDto | null,
): Promise<InvitationLinkPreviewDto> {
  const admin = getAdminClient()
  const tokenHash = hashInvitationToken(token.trim())
  const { data, error } = await admin
    .from('group_order_invitations')
    .select(INVITATION_COLUMNS)
    .eq('token_hash', tokenHash)
    .eq('mode', 'link')
    .maybeSingle()

  if (error) {
    throw mapDatabaseError(error, 'Gagal memeriksa tautan undangan.')
  }
  if (!data) {
    throw new AppError(
      404,
      'INVITATION_NOT_FOUND',
      'Tautan undangan tidak ditemukan.',
    )
  }

  const row = data as SafeInvitationRow
  const status = linkStatusForRow(row)

  if (!authUser) {
    return { status, requiresLogin: true, canRespond: false }
  }
  if (!profile) {
    return { status, requiresProfile: true, canRespond: false }
  }
  if (status !== 'valid') {
    return { status, canRespond: false }
  }

  const [order] = await loadOrdersHydrated(admin, [row.group_order_id])
  if (!order) {
    throw new AppError(
      404,
      'GROUP_ORDER_NOT_FOUND',
      'Group order untuk undangan ini tidak ditemukan.',
    )
  }
  if (order.status === 'finalized') {
    return { status, canRespond: false, reason: 'order_finalized' }
  }
  if (profile.businessId === row.inviter_business_id) {
    return { status, canRespond: false, reason: 'self' }
  }
  if (order.items.some((item) => item.businessId === profile.businessId)) {
    return { status, canRespond: false, reason: 'already_participant' }
  }

  const { data: businessData, error: businessError } = await admin
    .from('businesses')
    .select('name')
    .eq('id', row.inviter_business_id)
    .maybeSingle()

  if (businessError) {
    throw mapDatabaseError(businessError, 'Gagal memuat informasi undangan.')
  }

  const firstItem = order.items[0]
  return {
    status,
    canRespond: true,
    invitation: {
      orderNumber: order.orderNumber,
      productName: firstItem?.productName ?? null,
      productUnit: firstItem?.unit ?? null,
      inviterBusinessName:
        (businessData as { name?: string | null } | null)?.name ?? null,
      expiresAt: row.expires_at,
    },
  }
}
