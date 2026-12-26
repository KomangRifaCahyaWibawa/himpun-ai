import type { NextFunction, Request, Response } from 'express'
import { authClient, createUserClient } from '../config/supabase.js'
import type { BusinessRow, UserRow } from '../types/index.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import { mapProfile } from '../utils/mappers.js'

function extractBearerToken(header: string | undefined): string | null {
  if (!header) return null
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  const token = match?.[1]?.trim()
  return token || null
}

async function attachAuthContext(req: Request, token: string): Promise<boolean> {
  const { data: authData, error: authError } =
    await authClient.auth.getUser(token)
  if (authError || !authData.user) return false

  req.authUser = {
    id: authData.user.id,
    email: authData.user.email ?? null,
  }

  // RLS-scoped client for this request; writes still use the server-only
  // admin client after explicit ownership/role checks.
  const userClient = createUserClient(token)
  req.supabase = userClient

  const { data: profileRow, error: profileError } = await userClient
    .from('users')
    .select(
      'id, business_id, full_name, email, role, created_at, updated_at, business:businesses(id, name, owner_name, business_type, address, created_at, updated_at)',
    )
    .eq('id', authData.user.id)
    .maybeSingle()

  if (profileError) {
    throw mapDatabaseError(profileError, 'Gagal memuat profil pengguna.')
  }

  if (profileRow) {
    req.profile = mapProfile(
      profileRow as UserRow & { business?: BusinessRow | BusinessRow[] | null },
    )
  }

  return true
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const token = extractBearerToken(req.header('authorization'))
    if (!token) {
      throw new AppError(
        401,
        'UNAUTHORIZED',
        'Token autentikasi tidak ditemukan.',
      )
    }

    const attached = await attachAuthContext(req, token)
    if (!attached) {
      throw new AppError(
        401,
        'UNAUTHORIZED',
        'Token autentikasi tidak valid atau sudah kedaluwarsa.',
      )
    }
    next()
  } catch (error) {
    next(error)
  }
}

export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const token = extractBearerToken(req.header('authorization'))
    if (!token) return next()
    // Invalid or expired bearer tokens are treated as anonymous viewers.
    await attachAuthContext(req, token)
    next()
  } catch (error) {
    next(error)
  }
}

export function requireCompleteProfile(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (!req.profile) {
    return next(
      new AppError(
        403,
        'PROFILE_INCOMPLETE',
        'Profil UMKM belum lengkap. Lengkapi profil terlebih dahulu.',
      ),
    )
  }
  next()
}
