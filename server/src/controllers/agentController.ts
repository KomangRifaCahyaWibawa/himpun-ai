import type { Request, Response } from 'express'
import { runProcurementAgent } from '../agents/procurementAgent.js'
import type { AgentRunBody } from '../types/schemas.js'

export async function postAgentRun(req: Request, res: Response) {
  const body = req.validated.body as AgentRunBody
  const userClient = req.supabase!
  const profile = req.profile!

  const result = await runProcurementAgent(userClient, profile, body.instruction)

  const response = {
    kind: result.kind,
    message: result.message,
    steps: result.steps,
    ...(result.product ? { product: result.product } : {}),
    ...(result.supplierComparison ? { supplierComparison: result.supplierComparison } : {}),
    ...(result.calculation ? { calculation: result.calculation } : {}),
    ...(result.draft ? { draft: result.draft } : {}),
  }

  res.status(200).json({ data: response })
}