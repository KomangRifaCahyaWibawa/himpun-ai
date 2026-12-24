import type { SupabaseClient } from '@supabase/supabase-js'
import { getAdminClient } from '../config/supabase.js'
import type {
  ApprovalRow,
  GroupOrderStatus,
} from '../types/index.js'
import type { RespondApprovalBody } from '../types/schemas.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import {
  mapApproval,
  type ApprovalDto,
  type GroupOrderDto,
  type ProfileDto,
} from '../utils/mappers.js'
import {
  getGroupOrder,
  loadOrdersHydrated,
} from './orderService.js'

export interface ApprovalSummaryDto {
  id: string
  orderNumber: string
  status: GroupOrderStatus
  draftVersion: number
  supplierId: string
  supplierName: string | null
  productId: string | null
  productName: string | null
  unit: string | null
  totalQuantity: number
  totalAmount: number
  itemCount: number
  approvedCount: number
  pendingCount: number
  rejectedCount: number
}

export interface ApprovalWithOrderDto extends ApprovalDto {
  groupOrder: ApprovalSummaryDto | null
}

export async function listApprovals(
  userClient: SupabaseClient,
): Promise<ApprovalWithOrderDto[]> {
  const { data, error } = await userClient
    .from('approvals')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil data persetujuan.')
  }

  const approvals = (data ?? []) as ApprovalRow[]
  if (!approvals.length) return []

  const orderIds = [...new Set(approvals.map((approval) => approval.group_order_id))]

  // RLS exposes only orders this user still participates in (or all orders
  // for admins). Historical approvals of removed businesses must not leak
  // current order data, so check visibility before hydrating via admin.
  const { data: visibleData, error: visibleError } = await userClient
    .from('group_orders')
    .select('id, draft_version')
    .in('id', orderIds)

  if (visibleError) {
    throw mapDatabaseError(visibleError, 'Gagal memeriksa akses group order.')
  }

  const visibleVersionById = new Map(
    ((visibleData ?? []) as Array<{ id: string; draft_version: number }>).map(
      (row) => [row.id, row.draft_version],
    ),
  )
  const currentApprovals = approvals.filter(
    (approval) =>
      visibleVersionById.get(approval.group_order_id) === approval.draft_version,
  )
  if (!currentApprovals.length) return []

  const currentOrderIds = [
    ...new Set(currentApprovals.map((approval) => approval.group_order_id)),
  ]
  const orders = await loadOrdersHydrated(getAdminClient(), currentOrderIds)
  const ordersById = new Map(orders.map((order) => [order.id, order]))

  return currentApprovals.map((approval) => {
    const order = ordersById.get(approval.group_order_id)
    const hydratedApproval = order?.approvals.find(
      (item) => item.id === approval.id,
    )

    return {
      ...mapApproval(approval),
      businessName: hydratedApproval?.businessName ?? null,
      groupOrder: order
        ? {
            id: order.id,
            orderNumber: order.orderNumber,
            status: order.status,
            draftVersion: order.draftVersion,
            supplierId: order.supplierId,
            supplierName: order.supplier?.name ?? null,
            productId: order.productId,
            productName: order.items[0]?.productName ?? null,
            unit: order.items[0]?.unit ?? null,
            totalQuantity: order.totalQuantity,
            totalAmount: order.totalAmount,
            itemCount: order.items.length,
            approvedCount: order.approvals.filter(
              (item) => item.status === 'approved',
            ).length,
            pendingCount: order.approvals.filter(
              (item) => item.status === 'pending',
            ).length,
            rejectedCount: order.approvals.filter(
              (item) => item.status === 'rejected',
            ).length,
          }
        : null,
    }
  })
}

export interface ApprovalDetailDto {
  approval: ApprovalDto
  order: GroupOrderDto
}

export async function getApprovalDetail(
  userClient: SupabaseClient,
  approvalId: string,
): Promise<ApprovalDetailDto> {
  const admin = getAdminClient()
  const { data: approvalData, error: approvalError } = await userClient
    .from('approvals')
    .select('*')
    .eq('id', approvalId)
    .maybeSingle()

  if (approvalError) {
    throw mapDatabaseError(approvalError, 'Gagal mengambil data persetujuan.')
  }
  if (!approvalData) {
    const { data: exists, error: existsError } = await admin
      .from('approvals')
      .select('id')
      .eq('id', approvalId)
      .maybeSingle()

    if (existsError) {
      throw mapDatabaseError(existsError, 'Gagal memeriksa persetujuan.')
    }
    if (exists) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Persetujuan ini milik UMKM lain.',
      )
    }
    throw new AppError(
      404,
      'APPROVAL_NOT_FOUND',
      'Persetujuan tidak ditemukan.',
    )
  }

  const approval = approvalData as ApprovalRow

  // Confirm the order itself is visible under userClient RLS before loading
  // its full current state with the service role.
  const { data: visibleOrder, error: visibleError } = await userClient
    .from('group_orders')
    .select('id')
    .eq('id', approval.group_order_id)
    .maybeSingle()

  if (visibleError) {
    throw mapDatabaseError(visibleError, 'Gagal memeriksa akses group order.')
  }
  if (!visibleOrder) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Anda bukan peserta group order ini.',
    )
  }

  const [order] = await loadOrdersHydrated(admin, [approval.group_order_id])
  if (!order) {
    throw new AppError(
      404,
      'GROUP_ORDER_NOT_FOUND',
      'Group order tidak ditemukan.',
    )
  }
  if (approval.draft_version !== order.draftVersion) {
    throw new AppError(
      409,
      'APPROVAL_STALE_VERSION',
      'Draft group order sudah direvisi. Muat ulang persetujuan terbaru.',
    )
  }

  const hydratedApproval = order.approvals.find(
    (item) => item.id === approval.id,
  )
  return {
    approval: hydratedApproval ?? mapApproval(approval),
    order,
  }
}

export interface ApprovalStatusDto {
  groupOrderId: string
  status: GroupOrderStatus
  draftVersion: number
  participantCount: number
  approvalCount: number
  approvedCount: number
  pendingCount: number
  rejectedCount: number
  allApproved: boolean
  canFinalize: boolean
}

export async function getApprovalStatus(
  userClient: SupabaseClient,
  orderId: string,
): Promise<ApprovalStatusDto> {
  const order = await getGroupOrder(userClient, orderId)
  const participantBusinessIds = new Set(
    order.items.map((item) => item.businessId),
  )
  const approvedBusinessIds = new Set(
    order.approvals
      .filter((approval) => approval.status === 'approved')
      .map((approval) => approval.businessId),
  )
  const approvedCount = order.approvals.filter(
    (approval) => approval.status === 'approved',
  ).length
  const pendingCount = order.approvals.filter(
    (approval) => approval.status === 'pending',
  ).length
  const rejectedCount = order.approvals.filter(
    (approval) => approval.status === 'rejected',
  ).length
  const allApproved =
    participantBusinessIds.size > 0 &&
    order.approvals.length === participantBusinessIds.size &&
    pendingCount === 0 &&
    rejectedCount === 0 &&
    [...participantBusinessIds].every((id) => approvedBusinessIds.has(id))

  return {
    groupOrderId: order.id,
    status: order.status,
    draftVersion: order.draftVersion,
    participantCount: participantBusinessIds.size,
    approvalCount: order.approvals.length,
    approvedCount,
    pendingCount,
    rejectedCount,
    allApproved,
    canFinalize: order.status === 'approved' && allApproved,
  }
}

export interface RespondApprovalResult {
  approval: ApprovalDto
  groupOrderStatus: GroupOrderStatus
  draftVersion: number
}

interface RespondApprovalRpcResult {
  approval: ApprovalRow
  groupOrderStatus: GroupOrderStatus
  draftVersion: number
}

function mapRespondError(error: {
  code?: string | null
  message?: string | null
}): AppError {
  const message = error.message ?? ''

  if (message.includes('APPROVAL_NOT_FOUND')) {
    return new AppError(
      404,
      'APPROVAL_NOT_FOUND',
      'Persetujuan tidak ditemukan.',
    )
  }
  if (message.includes('GROUP_ORDER_NOT_FOUND')) {
    return new AppError(
      404,
      'GROUP_ORDER_NOT_FOUND',
      'Group order tidak ditemukan.',
    )
  }
  if (message.includes('APPROVAL_FORBIDDEN')) {
    return new AppError(
      403,
      'FORBIDDEN',
      'Anda hanya dapat merespons persetujuan untuk UMKM Anda sendiri.',
    )
  }
  if (message.includes('APPROVAL_STALE_VERSION')) {
    return new AppError(
      409,
      'APPROVAL_STALE_VERSION',
      'Draft group order sudah direvisi. Muat ulang status persetujuan terbaru.',
    )
  }
  if (message.includes('ORDER_NOT_PENDING')) {
    return new AppError(
      409,
      'ORDER_NOT_PENDING',
      'Group order ini sudah tidak menunggu persetujuan.',
    )
  }
  if (message.includes('APPROVAL_ALREADY_RESPONDED')) {
    return new AppError(
      409,
      'APPROVAL_ALREADY_RESPONDED',
      'Persetujuan ini sudah diproses sebelumnya.',
    )
  }
  if (
    message.includes('INVALID_APPROVAL_DECISION') ||
    message.includes('INVALID_REJECTION_REASON')
  ) {
    return new AppError(
      400,
      'INVALID_DATA',
      'Keputusan persetujuan tidak valid.',
    )
  }
  return mapDatabaseError(error, 'Gagal menyimpan persetujuan.')
}

export async function respondApproval(
  profile: ProfileDto,
  approvalId: string,
  input: RespondApprovalBody,
): Promise<RespondApprovalResult> {
  // Writes are backend-only. Identity comes from the verified profile and the
  // RPC rechecks membership against the approval business atomically.
  const admin = getAdminClient()
  const rejectionReason =
    input.decision === 'rejected' ? input.rejectionReason.trim() : null

  const { data, error } = await admin.rpc('respond_to_approval', {
    p_approval_id: approvalId,
    p_approver_user_id: profile.id,
    p_decision: input.decision,
    p_rejection_reason: rejectionReason,
  })

  if (error) {
    throw mapRespondError(error)
  }

  const result = (Array.isArray(data) ? data[0] : data) as
    | RespondApprovalRpcResult
    | null
  if (!result?.approval) {
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'Persetujuan tersimpan tetapi respons database tidak valid.',
    )
  }

  return {
    approval: mapApproval(result.approval),
    groupOrderStatus: result.groupOrderStatus,
    draftVersion: result.draftVersion,
  }
}
