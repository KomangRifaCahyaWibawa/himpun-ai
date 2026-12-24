import { Router } from 'express'
import {
  getApprovalById,
  getApprovals,
  postApproval,
} from '../controllers/approvalController.js'
import { authenticate, requireCompleteProfile } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParamSchema, respondApprovalBodySchema } from '../types/schemas.js'

export const approvalsRouter = Router()

approvalsRouter.use(authenticate, requireCompleteProfile)
approvalsRouter.get('/', getApprovals)
approvalsRouter.get(
  '/:id',
  validate({ params: idParamSchema }),
  getApprovalById,
)
approvalsRouter.post(
  '/:id',
  validate({ params: idParamSchema, body: respondApprovalBodySchema }),
  postApproval,
)
