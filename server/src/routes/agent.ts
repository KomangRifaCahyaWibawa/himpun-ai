import { Router } from 'express'
import { postAgentRun } from '../controllers/agentController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { agentRunBodySchema } from '../types/schemas.js'

export const agentRouter = Router()

agentRouter.use(authenticate, requireCompleteProfile)
agentRouter.post('/run', validate({ body: agentRunBodySchema }), postAgentRun)