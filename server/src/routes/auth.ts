import { Router } from 'express'
import {
  getMe,
  postCompleteProfile,
} from '../controllers/profileController.js'
import { authenticate } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { completeProfileBodySchema } from '../types/schemas.js'

export const authRouter = Router()

authRouter.get('/me', authenticate, getMe)
authRouter.post(
  '/auth/complete-profile',
  authenticate,
  validate({ body: completeProfileBodySchema }),
  postCompleteProfile,
)
