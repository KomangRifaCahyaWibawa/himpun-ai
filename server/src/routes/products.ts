import { Router } from 'express'
import { getProduct, getProducts } from '../controllers/catalogController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParamSchema, productListQuerySchema } from '../types/schemas.js'

export const productsRouter = Router()

productsRouter.use(authenticate, requireCompleteProfile)
productsRouter.get(
  '/',
  validate({ query: productListQuerySchema }),
  getProducts,
)
productsRouter.get('/:id', validate({ params: idParamSchema }), getProduct)
