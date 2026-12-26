import type {
  CreateInvitationResult,
  GroupOrderInvitation,
  InvitationAcceptResult,
  InvitationLinkPreview,
} from '../types'
import { apiRequest } from './api'

export type CreateInvitationInput =
  | {
      mode: 'email'
      groupOrderId: string
      email: string
      message?: string
    }
  | {
      mode: 'link'
      groupOrderId: string
      message?: string
    }

export function listIncomingInvitations(): Promise<GroupOrderInvitation[]> {
  return apiRequest<GroupOrderInvitation[]>('/api/invitations/incoming')
}

export function listOutgoingInvitations(): Promise<GroupOrderInvitation[]> {
  return apiRequest<GroupOrderInvitation[]>('/api/invitations/outgoing')
}

export function createInvitation(
  input: CreateInvitationInput,
): Promise<CreateInvitationResult> {
  return apiRequest<CreateInvitationResult>('/api/invitations', {
    method: 'POST',
    body: input,
  })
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

export function declineInvitation(
  id: string,
  reason?: string,
): Promise<GroupOrderInvitation> {
  const body = reason?.trim() ? { reason: reason.trim() } : {}
  return apiRequest<GroupOrderInvitation>(
    `/api/invitations/${encodeURIComponent(id)}/decline`,
    { method: 'POST', body },
  )
}

export function cancelInvitation(id: string): Promise<GroupOrderInvitation> {
  return apiRequest<GroupOrderInvitation>(
    `/api/invitations/${encodeURIComponent(id)}/cancel`,
    { method: 'POST' },
  )
}

export function previewInvitationLink(
  token: string,
): Promise<InvitationLinkPreview> {
  return apiRequest<InvitationLinkPreview>(
    `/api/invitations/link/${encodeURIComponent(token)}`,
    { auth: 'optional' },
  )
}

export function acceptInvitationByToken(
  token: string,
  quantity: number,
): Promise<InvitationAcceptResult> {
  return apiRequest<InvitationAcceptResult>(
    `/api/invitations/link/${encodeURIComponent(token)}/accept`,
    { method: 'POST', body: { quantity } },
  )
}

export function declineInvitationByToken(
  token: string,
  reason?: string,
): Promise<GroupOrderInvitation> {
  const body = reason?.trim() ? { reason: reason.trim() } : {}
  return apiRequest<GroupOrderInvitation>(
    `/api/invitations/link/${encodeURIComponent(token)}/decline`,
    { method: 'POST', body },
  )
}
