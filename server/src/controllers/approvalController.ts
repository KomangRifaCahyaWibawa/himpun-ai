import type { Request, Response } from 'express'
import {
  getApprovalDetail,
  listApprovals,
  respondApproval,
} from '../services/approvalService.js'
import type { RespondApprovalBody } from '../types/schemas.js'

export async function getApprovals(req: Request, res: Response) {
  const data = await listApprovals(req.supabase!)
  res.json({ data })
}

export async function getApprovalById(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const data = await getApprovalDetail(req.supabase!, id)
  res.json({ data })
}

export async function postApproval(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const body = req.validated.body as RespondApprovalBody
  const data = await respondApproval(req.profile!, id, body)
  res.json({ data })
}
