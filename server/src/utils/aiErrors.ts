import { AppError } from './errors.js'

export type AiErrorCode =
  | 'GEMINI_API_KEY_MISSING'
  | 'GEMINI_MODEL_UNAVAILABLE'
  | 'GEMINI_REQUEST_FAILED'
  | 'GEMINI_RATE_LIMIT'
  | 'GEMINI_TIMEOUT'
  | 'GEMINI_INVALID_RESPONSE'
  | 'TOOL_EXECUTION_LIMIT'
  | 'TOOL_EXECUTION_ERROR'
  | 'APPROVAL_BYPASS_ATTEMPT'
  | 'VALIDATION_ERROR'

export interface AiErrorResponse {
  code: AiErrorCode
  userMessage: string
  retryable: boolean
}

const errorMap: Record<AiErrorCode, Omit<AiErrorResponse, 'code'>> = {
  GEMINI_API_KEY_MISSING: {
    userMessage: 'Layanan AI belum dikonfigurasi dengan benar. Silakan hubungi administrator.',
    retryable: false,
  },
  GEMINI_MODEL_UNAVAILABLE: {
    userMessage: 'Model AI yang dikonfigurasi tidak tersedia saat ini. Silakan hubungi administrator atau coba lagi nanti.',
    retryable: true,
  },
  GEMINI_REQUEST_FAILED: {
    userMessage: 'Terjadi kesalahan saat memproses permintaan AI. Silakan coba lagi.',
    retryable: true,
  },
  GEMINI_RATE_LIMIT: {
    userMessage: 'Layanan AI sedang membatasi permintaan. Silakan tunggu sebentar lalu coba lagi.',
    retryable: true,
  },
  GEMINI_TIMEOUT: {
    userMessage: 'Proses AI memakan waktu terlalu lama. Silakan coba lagi dengan instruksi yang lebih sederhana.',
    retryable: true,
  },
  GEMINI_INVALID_RESPONSE: {
    userMessage: 'Respons AI tidak dapat diproses. Silakan coba ulangi instruksi.',
    retryable: true,
  },
  TOOL_EXECUTION_LIMIT: {
    userMessage: 'Proses AI terlalu panjang. Silakan berikan instruksi yang lebih spesifik.',
    retryable: false,
  },
  TOOL_EXECUTION_ERROR: {
    userMessage: 'Terjadi kesalahan saat memproses data. Silakan coba lagi.',
    retryable: true,
  },
  APPROVAL_BYPASS_ATTEMPT: {
    userMessage: 'Agent tidak dapat memfinalisasi atau mengubah persetujuan. Agent hanya dapat membuat draft yang menunggu persetujuan manusia.',
    retryable: false,
  },
  VALIDATION_ERROR: {
    userMessage: 'Data yang dikirim tidak valid. Silakan periksa kembali permintaan Anda.',
    retryable: false,
  },
}

function statusFor(code: AiErrorCode): number {
  if (code === 'GEMINI_RATE_LIMIT') return 429
  if (code === 'GEMINI_TIMEOUT') return 504
  if (code === 'GEMINI_API_KEY_MISSING') return 503
  if (code === 'GEMINI_MODEL_UNAVAILABLE') return 502
  return 502
}

export function createAiError(code: AiErrorCode): AppError {
  const mapping = errorMap[code]
  return new AppError(statusFor(code), code, mapping.userMessage, {
    retryable: mapping.retryable,
  })
}

export function mapGeminiError(error: unknown): AppError {
  if (error instanceof AppError) return error

  if (error && typeof error === 'object') {
    const err = error as {
      status?: number
      code?: number | string
      name?: string
      message?: string
    }
    const message = (err.message ?? '').toLowerCase()
    const errCode = typeof err.code === 'number' ? err.code : undefined

    if (
      err.status === 429 ||
      errCode === 429 ||
      message.includes('resource_exhausted') ||
      message.includes('rate limit') ||
      message.includes('quota')
    ) {
      return createAiError('GEMINI_RATE_LIMIT')
    }
    if (
      err.status === 404 ||
      errCode === 404 ||
      message.includes('is not found for api version') ||
      (message.includes('model') && message.includes('not found'))
    ) {
      return createAiError('GEMINI_MODEL_UNAVAILABLE')
    }
    if (
      err.status === 401 ||
      err.status === 403 ||
      errCode === 401 ||
      errCode === 403 ||
      message.includes('api key') ||
      message.includes('unauthenticated') ||
      message.includes('permission denied')
    ) {
      return createAiError('GEMINI_API_KEY_MISSING')
    }
    if (
      err.name === 'AbortError' ||
      message.includes('timeout') ||
      message.includes('deadline') ||
      message.includes('aborted')
    ) {
      return createAiError('GEMINI_TIMEOUT')
    }
  }

  return createAiError('GEMINI_REQUEST_FAILED')
}

export function isTransientGeminiError(error: unknown): boolean {
  if (error instanceof AppError) return false
  if (!error || typeof error !== 'object') return false

  const err = error as {
    status?: number
    code?: number | string
    name?: string
    message?: string
  }
  const status = err.status ?? (typeof err.code === 'number' ? err.code : undefined)
  if (status === 408 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true
  }

  const message = (err.message ?? '').toLowerCase()
  return (
    err.name === 'AbortError' ||
    err.name === 'TimeoutError' ||
    message.includes('timeout') ||
    message.includes('deadline') ||
    message.includes('aborted') ||
    message.includes('fetch failed')
  )
}
