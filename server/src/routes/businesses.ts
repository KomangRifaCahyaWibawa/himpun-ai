import { Router } from 'express'
import { getBusinesses } from '../controllers/catalogController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'

export const businessesRouter = Router()

businessesRouter.use(authenticate, requireCompleteProfile)
businessesRouter.get('/', getBusinesses)
