import { supabase } from './supabase'

const rawApiUrl = import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3000'
export const API_URL = rawApiUrl.replace(/\/+$/, '')

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  auth?: boolean | 'optional'
}

interface ErrorPayload {
  error?: {
    code?: unknown
    message?: unknown
    details?: unknown
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, auth = true } = options
  const headers: Record<string, string> = { Accept: 'application/json' }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (auth === 'optional') {
      if (!error && session) {
        headers.Authorization = `Bearer ${session.access_token}`
      }
    } else {
      if (error || !session) {
        throw new ApiError(
          401,
          'UNAUTHORIZED',
          'Sesi Anda telah berakhir. Silakan masuk kembali.',
        )
      }
      headers.Authorization = `Bearer ${session.access_token}`
    }
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
    )
  }

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const errorPayload = (payload as ErrorPayload | null)?.error
    const code =
      typeof errorPayload?.code === 'string'
        ? errorPayload.code
        : 'REQUEST_FAILED'
    const message =
      typeof errorPayload?.message === 'string' && errorPayload.message.trim()
        ? errorPayload.message
        : 'Terjadi kesalahan saat memproses permintaan.'

    throw new ApiError(response.status, code, message, errorPayload?.details)
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data
  }

  return payload as T
}

export function getErrorMessage(
  error: unknown,
  fallback = 'Terjadi kesalahan. Silakan coba lagi.',
): string {
  if (error instanceof ApiError) return error.message || fallback
  if (error instanceof Error && error.message) return error.message
  return fallback
}
