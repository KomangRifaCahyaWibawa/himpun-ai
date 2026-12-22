import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../utils/errors.js'

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan' },
  })
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  if (res.headersSent) {
    return next(error)
  }

  if (error instanceof AppError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    })
  }

  if (error && typeof error === 'object') {
    const maybeError = error as { type?: string; status?: number }

    if (
      maybeError.type === 'entity.parse.failed' ||
      (error instanceof SyntaxError && maybeError.status === 400)
    ) {
      return res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: 'Format JSON pada body request tidak valid.',
        },
      })
    }

    if (maybeError.type === 'entity.too.large' || maybeError.status === 413) {
      return res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Ukuran body request melebihi batas 100 KB.',
        },
      })
    }
  }

  console.error(
    '[server]',
    error instanceof Error ? (error.stack ?? error.message) : 'Unknown error',
  )
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Terjadi kesalahan pada server.',
    },
  })
}
