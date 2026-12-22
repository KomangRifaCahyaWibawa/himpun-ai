import { Router } from 'express'
import {
  getGroupOrderById,
  getGroupOrderItemsByOrderId,
  getGroupOrders,
  postFinalizeGroupOrder,
  postGroupOrder,
} from '../controllers/orderController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  createGroupOrderBodySchema,
  idParamSchema,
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
ordersRouter.post(
  '/:id/finalize',
  validate({ params: idParamSchema }),
  postFinalizeGroupOrder,
)
ordersRouter.get('/:id', validate({ params: idParamSchema }), getGroupOrderById)
