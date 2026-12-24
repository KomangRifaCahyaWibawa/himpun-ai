import type { Request, Response } from 'express'
import {
  acceptInvitation,
  cancelInvitation,
  createInvitation,
  declineInvitation,
  listIncomingInvitations,
  listInvitationCandidates,
  listOrderInvitations,
} from '../services/invitationService.js'
import type {
  AcceptInvitationBody,
  CreateInvitationBody,
  InvitationCandidateQuery,
} from '../types/schemas.js'

export async function getInvitationCandidates(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const query = req.validated.query as InvitationCandidateQuery
  const data = await listInvitationCandidates(
    req.supabase!,
    req.profile!,
    id,
    query,
  )
  res.json({ data })
}

export async function getOrderInvitations(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const data = await listOrderInvitations(req.supabase!, req.profile!, id)
  res.json({ data })
}

export async function postInvitation(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const body = req.validated.body as CreateInvitationBody
  const data = await createInvitation(req.supabase!, req.profile!, id, body)
  res.status(201).json({ data })
}

export async function getIncomingInvitations(req: Request, res: Response) {
  const data = await listIncomingInvitations(req.profile!)
  res.json({ data })
}

export async function postAcceptInvitation(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const body = req.validated.body as AcceptInvitationBody
  const data = await acceptInvitation(req.profile!, id, body)
  res.json({ data })
}

export async function postDeclineInvitation(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const data = await declineInvitation(req.profile!, id)
  res.json({ data })
}

export async function postCancelInvitation(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const data = await cancelInvitation(req.profile!, id)
  res.json({ data })
}
