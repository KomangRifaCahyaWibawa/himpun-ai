import type { Request, Response } from 'express'
import { completeProfile } from '../services/profileService.js'
import type { CompleteProfileBody } from '../types/schemas.js'

export async function getMe(req: Request, res: Response) {
  res.json({
    data: {
      user: req.authUser ?? null,
      profile: req.profile ?? null,
    },
  })
}

export async function postCompleteProfile(req: Request, res: Response) {
  const body = req.validated.body as CompleteProfileBody
  const result = await completeProfile(req.authUser!, body)
  res.status(result.created ? 201 : 200).json({ data: result.profile })
}
