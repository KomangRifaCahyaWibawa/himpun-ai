import type { Request, Response } from 'express'
import {
  acceptInvitation,
  acceptInvitationByToken,
  cancelInvitation,
  createInvitation,
  declineInvitation,
  declineInvitationByToken,
  listIncomingInvitations,
  listOutgoingInvitations,
  previewInvitationLink,
} from '../services/invitationService.js'
import type {
  AcceptInvitationBody,
  CreateInvitationBody,
  DeclineInvitationBody,
  TokenParam,
} from '../types/schemas.js'

export async function getInvitationLinkPreview(req: Request, res: Response) {
  const { token } = req.validated.params as TokenParam
  const data = await previewInvitationLink(
    token,
    req.authUser ?? null,
    req.profile ?? null,
  )
  res.json({ data })
}

export async function postAcceptInvitationByToken(req: Request, res: Response) {
  const { token } = req.validated.params as TokenParam
  const body = req.validated.body as AcceptInvitationBody
  const data = await acceptInvitationByToken(req.profile!, token, body)
  res.json({ data })
}

export async function postDeclineInvitationByToken(
  req: Request,
  res: Response,
) {
  const { token } = req.validated.params as TokenParam
  const body = (req.validated.body ?? {}) as DeclineInvitationBody
  const data = await declineInvitationByToken(req.profile!, token, body)
  res.json({ data })
}

export async function getIncomingInvitations(req: Request, res: Response) {
  const data = await listIncomingInvitations(req.profile!)
  res.json({ data })
}

export async function getOutgoingInvitations(req: Request, res: Response) {
  const data = await listOutgoingInvitations(req.profile!)
  res.json({ data })
}

export async function postInvitation(req: Request, res: Response) {
  const body = req.validated.body as CreateInvitationBody
  const data = await createInvitation(req.profile!, body)
  res.status(201).json({ data })
}

export async function postAcceptInvitation(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const body = req.validated.body as AcceptInvitationBody
  const data = await acceptInvitation(req.profile!, id, body)
  res.json({ data })
}

export async function postDeclineInvitation(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const body = (req.validated.body ?? {}) as DeclineInvitationBody
  const data = await declineInvitation(req.profile!, id, body)
  res.json({ data })
}

export async function postCancelInvitation(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const data = await cancelInvitation(req.profile!, id)
  res.json({ data })
}
