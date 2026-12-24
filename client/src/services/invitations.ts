import type {
  GroupOrderInvitation,
  InvitationAcceptResult,
  InvitationCandidate,
} from '../types'
import { apiRequest } from './api'

export function searchInvitationCandidates(
  orderId: string,
  search: string,
): Promise<InvitationCandidate[]> {
  const params = new URLSearchParams()
  if (search.trim()) params.set('search', search.trim())
  const query = params.toString()
  return apiRequest<InvitationCandidate[]>(
    `/api/group-orders/${encodeURIComponent(orderId)}/invitation-candidates${query ? `?${query}` : ''}`,
  )
}

export function listOrderInvitations(
  orderId: string,
): Promise<GroupOrderInvitation[]> {
  return apiRequest<GroupOrderInvitation[]>(
    `/api/group-orders/${encodeURIComponent(orderId)}/invitations`,
  )
}

export function createInvitation(
  orderId: string,
  input: { inviteeBusinessId: string; message?: string },
): Promise<GroupOrderInvitation> {
  return apiRequest<GroupOrderInvitation>(
    `/api/group-orders/${encodeURIComponent(orderId)}/invitations`,
    { method: 'POST', body: input },
  )
}

export function listIncomingInvitations(): Promise<GroupOrderInvitation[]> {
  return apiRequest<GroupOrderInvitation[]>('/api/invitations/incoming')
}

export function acceptInvitation(
  id: string,
  quantity: number,
): Promise<InvitationAcceptResult> {
  return apiRequest<InvitationAcceptResult>(
    `/api/invitations/${encodeURIComponent(id)}/accept`,
    { method: 'POST', body: { quantity } },
  )
}

export function declineInvitation(id: string): Promise<GroupOrderInvitation> {
  return apiRequest<GroupOrderInvitation>(
    `/api/invitations/${encodeURIComponent(id)}/decline`,
    { method: 'POST' },
  )
}

export function cancelInvitation(id: string): Promise<GroupOrderInvitation> {
  return apiRequest<GroupOrderInvitation>(
    `/api/invitations/${encodeURIComponent(id)}/cancel`,
    { method: 'POST' },
  )
}
