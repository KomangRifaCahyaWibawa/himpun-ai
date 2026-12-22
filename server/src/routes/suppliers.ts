import { Router } from 'express'
import {
  getSupplierPrices,
  getSuppliers,
} from '../controllers/catalogController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { supplierPriceListQuerySchema } from '../types/schemas.js'

export const suppliersRouter = Router()
suppliersRouter.use(authenticate, requireCompleteProfile)
suppliersRouter.get('/', getSuppliers)

export const supplierPricesRouter = Router()
supplierPricesRouter.use(authenticate, requireCompleteProfile)
supplierPricesRouter.get(
  '/',
  validate({ query: supplierPriceListQuerySchema }),
  getSupplierPrices,
)
