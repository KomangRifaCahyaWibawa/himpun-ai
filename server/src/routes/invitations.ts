import { Router } from 'express'
import {
  getIncomingInvitations,
  getInvitationLinkPreview,
  getOutgoingInvitations,
  postAcceptInvitation,
  postAcceptInvitationByToken,
  postCancelInvitation,
  postDeclineInvitation,
  postDeclineInvitationByToken,
  postInvitation,
} from '../controllers/invitationController.js'
import {
  authenticate,
  optionalAuthenticate,
  requireCompleteProfile,
} from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  acceptInvitationBodySchema,
  createInvitationBodySchema,
  declineInvitationBodySchema,
  idParamSchema,
  tokenParamSchema,
} from '../types/schemas.js'

export const invitationsRouter = Router()

// Public preview: never requires login and never leaks draft internals.
invitationsRouter.get(
  '/link/:token',
  optionalAuthenticate,
  validate({ params: tokenParamSchema }),
  getInvitationLinkPreview,
)
invitationsRouter.post(
  '/link/:token/accept',
  authenticate,
  requireCompleteProfile,
  validate({ params: tokenParamSchema, body: acceptInvitationBodySchema }),
  postAcceptInvitationByToken,
)
invitationsRouter.post(
  '/link/:token/decline',
  authenticate,
  requireCompleteProfile,
  validate({ params: tokenParamSchema, body: declineInvitationBodySchema }),
  postDeclineInvitationByToken,
)

invitationsRouter.use(authenticate, requireCompleteProfile)
invitationsRouter.get('/incoming', getIncomingInvitations)
invitationsRouter.get('/outgoing', getOutgoingInvitations)
invitationsRouter.post(
  '/',
  validate({ body: createInvitationBodySchema }),
  postInvitation,
)
invitationsRouter.post(
  '/:id/accept',
  validate({ params: idParamSchema, body: acceptInvitationBodySchema }),
  postAcceptInvitation,
)
invitationsRouter.post(
  '/:id/decline',
  validate({ params: idParamSchema, body: declineInvitationBodySchema }),
  postDeclineInvitation,
)
invitationsRouter.post(
  '/:id/cancel',
  validate({ params: idParamSchema }),
  postCancelInvitation,
)
