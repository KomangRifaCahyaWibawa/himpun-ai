import type {
  ApprovalDetail,
  ApprovalResult,
  ApprovalStatusSummary,
  ApprovalWithOrder,
} from '../types'
import { apiRequest } from './api'

export type ApprovalDecisionInput =
  | { decision: 'approved' }
  | { decision: 'rejected'; rejectionReason: string }

export function listApprovals(): Promise<ApprovalWithOrder[]> {
  return apiRequest<ApprovalWithOrder[]>('/api/approvals')
}

export function getApprovalDetail(id: string): Promise<ApprovalDetail> {
  return apiRequest<ApprovalDetail>(`/api/approvals/${encodeURIComponent(id)}`)
}

export function getApprovalStatus(
  orderId: string,
): Promise<ApprovalStatusSummary> {
  return apiRequest<ApprovalStatusSummary>(
    `/api/group-orders/${encodeURIComponent(orderId)}/approval-status`,
  )
}

export function respondToApproval(
  id: string,
  input: ApprovalDecisionInput,
): Promise<ApprovalResult> {
  return apiRequest<ApprovalResult>(
    `/api/approvals/${encodeURIComponent(id)}`,
    { method: 'POST', body: input },
  )
}
