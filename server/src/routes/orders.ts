import { Router } from 'express'
import {
  getGroupOrderApprovalStatus,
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
  idParamSchema,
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
  '/:id/approval-status',
  validate({ params: idParamSchema }),
  getGroupOrderApprovalStatus,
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
