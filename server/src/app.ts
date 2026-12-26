import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middleware/error.js'
import { agentRouter } from './routes/agent.js'
import { approvalsRouter } from './routes/approvals.js'
import { authRouter } from './routes/auth.js'
import { businessesRouter } from './routes/businesses.js'
import { invitationsRouter } from './routes/invitations.js'
import { needsRouter } from './routes/needs.js'
import { ordersRouter } from './routes/orders.js'
import { productsRouter } from './routes/products.js'
import {
  supplierPricesRouter,
  suppliersRouter,
} from './routes/suppliers.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(cors({ origin: env.clientOrigin }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'belanjabareng-api' })
  })

  app.use('/api', authRouter)
  app.use('/api/businesses', businessesRouter)
  app.use('/api/products', productsRouter)
  app.use('/api/suppliers', suppliersRouter)
  app.use('/api/supplier-prices', supplierPricesRouter)
  app.use('/api/needs', needsRouter)
  app.use('/api/group-orders', ordersRouter)
  app.use('/api/invitations', invitationsRouter)
  app.use('/api/approvals', approvalsRouter)
  app.use('/api/agent', agentRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

export const app = createApp()

export default app