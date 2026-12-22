import type { Request, Response } from 'express'
import { createNeed, listNeeds } from '../services/needService.js'
import type { CreateNeedBody, NeedListQuery } from '../types/schemas.js'

export async function getNeeds(req: Request, res: Response) {
  const query = req.validated.query as NeedListQuery
  const data = await listNeeds(req.supabase!, query)
  res.json({ data })
}

export async function postNeed(req: Request, res: Response) {
  const body = req.validated.body as CreateNeedBody
  const data = await createNeed(req.supabase!, req.profile!, body)
  res.status(201).json({ data })
}
