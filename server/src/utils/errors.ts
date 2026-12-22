export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

interface SupabaseLikeError {
  code?: string | null
  message?: string | null
}

export function mapDatabaseError(
  error: SupabaseLikeError,
  fallbackMessage = 'Gagal memproses data di database.',
): AppError {
  const code = error.code ?? ''
  const message = error.message ?? ''

  if (code === '23505') {
    return new AppError(409, 'CONFLICT', 'Data yang sama sudah ada.')
  }
  if (code === '23503') {
    return new AppError(400, 'INVALID_REFERENCE', 'Data referensi tidak ditemukan.')
  }
  if (code === '23514' || code === '22P02') {
    return new AppError(400, 'INVALID_DATA', 'Data yang dikirim tidak valid.')
  }
  if (code === '42501') {
    return new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki akses untuk operasi ini.')
  }
  if (code === 'PGRST116') {
    return new AppError(404, 'NOT_FOUND', 'Data tidak ditemukan.')
  }

  // Log only the error code/message, never request headers or env values.
  console.error(`[database] ${code || 'UNKNOWN'}: ${message}`)
  return new AppError(500, 'DATABASE_ERROR', fallbackMessage)
}
