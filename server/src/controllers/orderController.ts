import type { Request, Response } from 'express'
import { getApprovalStatus } from '../services/approvalService.js'
import {
  createGroupOrderDraft,
  finalizeGroupOrder,
  getGroupOrder,
  getGroupOrderItems,
  listGroupOrders,
  reviseGroupOrder,
} from '../services/orderService.js'
import type {
  CreateGroupOrderBody,
  ReviseGroupOrderBody,
} from '../types/schemas.js'

export async function getGroupOrders(req: Request, res: Response) {
  const data = await listGroupOrders(req.supabase!)
  res.json({ data })
}

export async function postGroupOrder(req: Request, res: Response) {
  const body = req.validated.body as CreateGroupOrderBody
  const data = await createGroupOrderDraft(req.supabase!, req.profile!, body)
  res.status(201).json({ data })
}

export async function getGroupOrderById(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const data = await getGroupOrder(req.supabase!, id)
  res.json({ data })
}

export async function getGroupOrderItemsByOrderId(
  req: Request,
  res: Response,
) {
  const { id } = req.validated.params as { id: string }
  const data = await getGroupOrderItems(req.supabase!, id)
  res.json({ data })
}

export async function getGroupOrderApprovalStatus(
  req: Request,
  res: Response,
) {
  const { id } = req.validated.params as { id: string }
  const data = await getApprovalStatus(req.supabase!, id)
  res.json({ data })
}

export async function postFinalizeGroupOrder(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const data = await finalizeGroupOrder(req.supabase!, req.profile!, id)
  res.json({ data })
}

export async function postReviseGroupOrder(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const body = req.validated.body as ReviseGroupOrderBody
  const data = await reviseGroupOrder(req.supabase!, req.profile!, id, body)
  res.json({ data })
}
