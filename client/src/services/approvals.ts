import type {
  ApprovalDetail,
  ApprovalResult,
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

export function respondToApproval(
  id: string,
  input: ApprovalDecisionInput,
): Promise<ApprovalResult> {
  return apiRequest<ApprovalResult>(
    `/api/approvals/${encodeURIComponent(id)}`,
    { method: 'POST', body: input },
  )
}
