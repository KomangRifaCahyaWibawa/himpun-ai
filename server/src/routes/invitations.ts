import { Router } from 'express'
import {
  getIncomingInvitations,
  postAcceptInvitation,
  postCancelInvitation,
  postDeclineInvitation,
} from '../controllers/invitationController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { acceptInvitationBodySchema, idParamSchema } from '../types/schemas.js'

export const invitationsRouter = Router()

invitationsRouter.use(authenticate, requireCompleteProfile)
invitationsRouter.get('/incoming', getIncomingInvitations)
invitationsRouter.post(
  '/:id/accept',
  validate({ params: idParamSchema, body: acceptInvitationBodySchema }),
  postAcceptInvitation,
)
invitationsRouter.post(
  '/:id/decline',
  validate({ params: idParamSchema }),
  postDeclineInvitation,
)
invitationsRouter.post(
  '/:id/cancel',
  validate({ params: idParamSchema }),
  postCancelInvitation,
)
