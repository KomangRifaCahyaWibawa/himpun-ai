import type { NextFunction, Request, Response } from 'express'
import type { ZodType } from 'zod'
import { AppError } from '../utils/errors.js'

interface ValidationSchemas {
  body?: ZodType
  query?: ZodType
  params?: ZodType
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const validated = { ...(req.validated ?? {}) }

    for (const key of ['body', 'query', 'params'] as const) {
      const schema = schemas[key]
      if (!schema) continue

      const source =
        key === 'body' ? req.body : key === 'query' ? req.query : req.params
      const parsed = schema.safeParse(source ?? {})

      if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }))
        return next(
          new AppError(
            400,
            'VALIDATION_ERROR',
            details[0]?.message ?? 'Input tidak valid.',
            details,
          ),
        )
      }

      validated[key] = parsed.data
    }

    req.validated = validated
    next()
  }
}
