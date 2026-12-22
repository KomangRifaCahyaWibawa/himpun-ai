import type { SupabaseClient } from '@supabase/supabase-js'
import { getAdminClient } from '../config/supabase.js'
import type {
  ApprovalRow,
  GroupOrderRow,
  GroupOrderStatus,
} from '../types/index.js'
import type { RespondApprovalBody } from '../types/schemas.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import { mapApproval, type ApprovalDto, type ProfileDto } from '../utils/mappers.js'
import { loadOrdersHydrated } from './orderService.js'

export interface ApprovalSummaryDto {
  id: string
  orderNumber: string
  status: GroupOrderStatus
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
  // userClient RLS already limited approvals to the user's own rows (or all
  // rows for admin); hydrate summaries for those verified orders.
  const orders = await loadOrdersHydrated(getAdminClient(), orderIds)
  const ordersById = new Map(orders.map((order) => [order.id, order]))

  return approvals.map((approval) => {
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

export interface RespondApprovalResult {
  approval: ApprovalDto
  groupOrderStatus: GroupOrderStatus
}

export async function respondApproval(
  profile: ProfileDto,
  approvalId: string,
  input: RespondApprovalBody,
): Promise<RespondApprovalResult> {
  // Service role is needed because writes are backend-only; access is enforced
  // below against profile.businessId from the verified JWT profile.
  const admin = getAdminClient()

  const { data: approvalData, error: approvalError } = await admin
    .from('approvals')
    .select('*')
    .eq('id', approvalId)
    .maybeSingle()

  if (approvalError) {
    throw mapDatabaseError(approvalError, 'Gagal memeriksa persetujuan.')
  }
  if (!approvalData) {
    throw new AppError(
      404,
      'APPROVAL_NOT_FOUND',
      'Persetujuan tidak ditemukan.',
    )
  }

  const approval = approvalData as ApprovalRow
  if (approval.business_id !== profile.businessId) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Anda hanya dapat merespons persetujuan untuk UMKM Anda sendiri.',
    )
  }

  const { data: orderData, error: orderError } = await admin
    .from('group_orders')
    .select('*')
    .eq('id', approval.group_order_id)
    .maybeSingle()

  if (orderError) {
    throw mapDatabaseError(orderError, 'Gagal memeriksa group order.')
  }
  if (!orderData) {
    throw new AppError(
      404,
      'GROUP_ORDER_NOT_FOUND',
      'Group order tidak ditemukan.',
    )
  }

  const order = orderData as GroupOrderRow
  if (order.status !== 'pending_approval') {
    throw new AppError(
      409,
      'ORDER_NOT_PENDING',
      'Group order ini sudah tidak menunggu persetujuan.',
    )
  }
  if (approval.status !== 'pending') {
    throw new AppError(
      409,
      'APPROVAL_ALREADY_RESPONDED',
      'Persetujuan ini sudah diproses sebelumnya.',
    )
  }

  const respondedAt = new Date().toISOString()
  const rejectionReason =
    input.decision === 'rejected' ? input.rejectionReason.trim() : null

  const { data: updatedData, error: updateError } = await admin
    .from('approvals')
    .update({
      status: input.decision,
      rejection_reason: rejectionReason,
      responded_at: respondedAt,
    })
    .eq('id', approvalId)
    .eq('business_id', profile.businessId)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle()

  if (updateError) {
    throw mapDatabaseError(updateError, 'Gagal menyimpan persetujuan.')
  }
  if (!updatedData) {
    throw new AppError(
      409,
      'APPROVAL_ALREADY_RESPONDED',
      'Persetujuan ini sudah diproses sebelumnya.',
    )
  }

  const { data: approvalsData, error: approvalsError } = await admin
    .from('approvals')
    .select('*')
    .eq('group_order_id', order.id)

  if (approvalsError) {
    throw mapDatabaseError(
      approvalsError,
      'Gagal memeriksa status persetujuan group order.',
    )
  }

  const approvals = (approvalsData ?? []) as ApprovalRow[]
  const hasRejected = approvals.some((item) => item.status === 'rejected')
  const allApproved =
    approvals.length > 0 &&
    approvals.every((item) => item.status === 'approved')
  const nextStatus: GroupOrderStatus = hasRejected
    ? 'needs_revision'
    : allApproved
      ? 'approved'
      : 'pending_approval'

  let groupOrderStatus: GroupOrderStatus = nextStatus

  if (nextStatus === 'needs_revision') {
    // A rejection wins over a concurrent approval, unless already finalized.
    const { data: updatedOrder, error: statusError } = await admin
      .from('group_orders')
      .update({ status: 'needs_revision' })
      .eq('id', order.id)
      .neq('status', 'finalized')
      .select('status')
      .maybeSingle()

    if (statusError) {
      throw mapDatabaseError(
        statusError,
        'Gagal memperbarui status group order.',
      )
    }
    if (updatedOrder) {
      groupOrderStatus = (updatedOrder as { status: GroupOrderStatus }).status
    }
  } else if (nextStatus === 'approved') {
    const { data: updatedOrder, error: statusError } = await admin
      .from('group_orders')
      .update({ status: 'approved' })
      .eq('id', order.id)
      .eq('status', 'pending_approval')
      .select('status')
      .maybeSingle()

    if (statusError) {
      throw mapDatabaseError(
        statusError,
        'Gagal memperbarui status group order.',
      )
    }
    if (updatedOrder) {
      groupOrderStatus = (updatedOrder as { status: GroupOrderStatus }).status
    } else {
      const { data: currentOrder } = await admin
        .from('group_orders')
        .select('status')
        .eq('id', order.id)
        .maybeSingle()
      if (currentOrder) {
        groupOrderStatus = (currentOrder as { status: GroupOrderStatus }).status
      }
    }
  }

  return {
    approval: mapApproval(updatedData as ApprovalRow),
    groupOrderStatus,
  }
}
