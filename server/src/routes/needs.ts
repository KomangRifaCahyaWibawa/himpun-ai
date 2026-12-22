import { Router } from 'express'
import { getNeeds, postNeed } from '../controllers/needController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  createNeedBodySchema,
  needListQuerySchema,
} from '../types/schemas.js'

export const needsRouter = Router()

needsRouter.use(authenticate, requireCompleteProfile)
needsRouter.get('/', validate({ query: needListQuerySchema }), getNeeds)
needsRouter.post('/', validate({ body: createNeedBodySchema }), postNeed)
