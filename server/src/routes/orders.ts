import { Router } from 'express'
import {
  getInvitationCandidates,
  getOrderInvitations,
  postInvitation,
} from '../controllers/invitationController.js'
import {
  getGroupOrderById,
  getGroupOrderItemsByOrderId,
  getGroupOrders,
  postFinalizeGroupOrder,
  postGroupOrder,
  postReviseGroupOrder,
} from '../controllers/orderController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  createGroupOrderBodySchema,
  createInvitationBodySchema,
  idParamSchema,
  invitationCandidateQuerySchema,
  reviseGroupOrderBodySchema,
} from '../types/schemas.js'

export const ordersRouter = Router()

ordersRouter.use(authenticate, requireCompleteProfile)
ordersRouter.get('/', getGroupOrders)
ordersRouter.post('/', validate({ body: createGroupOrderBodySchema }), postGroupOrder)
ordersRouter.get(
  '/:id/items',
  validate({ params: idParamSchema }),
  getGroupOrderItemsByOrderId,
)
ordersRouter.get(
  '/:id/invitation-candidates',
  validate({ params: idParamSchema, query: invitationCandidateQuerySchema }),
  getInvitationCandidates,
)
ordersRouter.get(
  '/:id/invitations',
  validate({ params: idParamSchema }),
  getOrderInvitations,
)
ordersRouter.post(
  '/:id/invitations',
  validate({ params: idParamSchema, body: createInvitationBodySchema }),
  postInvitation,
)
ordersRouter.post(
  '/:id/finalize',
  validate({ params: idParamSchema }),
  postFinalizeGroupOrder,
)
ordersRouter.post(
  '/:id/revise',
  validate({ params: idParamSchema, body: reviseGroupOrderBodySchema }),
  postReviseGroupOrder,
)
ordersRouter.get('/:id', validate({ params: idParamSchema }), getGroupOrderById)
