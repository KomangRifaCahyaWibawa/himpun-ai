import type { MeResponse, Profile } from '../types'
import { apiRequest } from './api'
import { supabase } from './supabase'

export interface CompleteProfileInput {
  ownerName: string
  businessName: string
  businessType: string
  address?: string
}

export class AuthFlowError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'AuthFlowError'
    this.code = code
  }
}

export function getMe(): Promise<MeResponse> {
  return apiRequest<MeResponse>('/api/me')
}

export function completeProfile(input: CompleteProfileInput): Promise<Profile> {
  return apiRequest<Profile>('/api/auth/complete-profile', {
    method: 'POST',
    body: input,
  })
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ hasSession: boolean }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  if (error) throw error
  return { hasSession: Boolean(data.session) }
}

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<{ hasSession: boolean }> {
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error
  if (data.user && data.user.identities?.length === 0) {
    throw new AuthFlowError(
      'user_already_exists',
      'Email sudah terdaftar. Silakan masuk dengan akun tersebut.',
    )
  }
  return { hasSession: Boolean(data.session) }
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) {
    const { error: localError } = await supabase.auth.signOut({
      scope: 'local',
    })
    if (localError) throw localError
  }
}

const authErrorMessages: Record<string, string> = {
  invalid_credentials: 'Email atau password salah.',
  email_not_confirmed:
    'Email belum dikonfirmasi. Periksa kotak masuk email Anda terlebih dahulu.',
  user_already_exists:
    'Email sudah terdaftar. Silakan masuk dengan akun tersebut.',
  email_exists: 'Email sudah terdaftar. Silakan masuk dengan akun tersebut.',
  weak_password:
    'Password terlalu lemah. Gunakan minimal 6 karakter yang sulit ditebak.',
  over_email_send_rate_limit:
    'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.',
  over_request_rate_limit:
    'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.',
  email_address_invalid: 'Format email tidak valid.',
  validation_failed: 'Data yang dimasukkan tidak valid. Periksa kembali.',
  signup_disabled: 'Pendaftaran akun sedang tidak tersedia.',
}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof AuthFlowError) return error.message

  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''
  const message =
    error instanceof Error
      ? error.message
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : ''

  if (code && authErrorMessages[code]) return authErrorMessages[code]

  const lower = message.toLowerCase()
  if (
    error instanceof TypeError ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('fetch failed')
  ) {
    return 'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi internet Anda lalu coba lagi.'
  }
  if (lower.includes('invalid login credentials')) {
    return authErrorMessages.invalid_credentials
  }
  if (lower.includes('email not confirmed')) {
    return authErrorMessages.email_not_confirmed
  }
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return authErrorMessages.user_already_exists
  }
  if (lower.includes('password') && lower.includes('at least')) {
    return authErrorMessages.weak_password
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return authErrorMessages.over_email_send_rate_limit
  }

  return 'Terjadi kesalahan autentikasi. Silakan coba lagi.'
}
