import { getAdminClient } from '../config/supabase.js'
import type { CompleteProfileBody } from '../types/schemas.js'
import type { AuthUser, BusinessRow, UserRow } from '../types/index.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import { mapProfile, type ProfileDto } from '../utils/mappers.js'

const PROFILE_SELECT =
  'id, business_id, full_name, email, role, created_at, updated_at, business:businesses(id, name, owner_name, business_type, address, created_at, updated_at)'

type ProfileRowWithBusiness = UserRow & {
  business?: BusinessRow | BusinessRow[] | null
}

export interface CompleteProfileResult {
  profile: ProfileDto
  created: boolean
}

export async function completeProfile(
  authUser: AuthUser,
  input: CompleteProfileBody,
): Promise<CompleteProfileResult> {
  if (!authUser.email) {
    throw new AppError(
      400,
      'EMAIL_REQUIRED',
      'Akun autentikasi tidak memiliki email.',
    )
  }

  const admin = getAdminClient()

  const { data: existing, error: existingError } = await admin
    .from('users')
    .select(PROFILE_SELECT)
    .eq('id', authUser.id)
    .maybeSingle()

  if (existingError) {
    throw mapDatabaseError(existingError, 'Gagal memeriksa profil pengguna.')
  }
  if (existing) {
    return {
      profile: mapProfile(existing as ProfileRowWithBusiness),
      created: false,
    }
  }

  const { data: business, error: businessError } = await admin
    .from('businesses')
    .insert({
      name: input.businessName,
      owner_name: input.ownerName,
      business_type: input.businessType,
      address: input.address?.trim() ? input.address.trim() : null,
    })
    .select('*')
    .single()

  if (businessError) {
    throw mapDatabaseError(businessError, 'Gagal membuat data UMKM.')
  }

  const businessRow = business as BusinessRow
  const { data: profile, error: profileError } = await admin
    .from('users')
    .insert({
      id: authUser.id,
      business_id: businessRow.id,
      full_name: input.ownerName,
      email: authUser.email.toLowerCase(),
      role: 'owner',
    })
    .select('*')
    .single()

  if (profileError) {
    // Compensating cleanup: avoid orphan business if profile insert fails.
    if (profileError.code === '23505') {
      const { data: racedProfile } = await admin
        .from('users')
        .select(PROFILE_SELECT)
        .eq('id', authUser.id)
        .maybeSingle()

      if (racedProfile) {
        await admin.from('businesses').delete().eq('id', businessRow.id)
        return {
          profile: mapProfile(racedProfile as ProfileRowWithBusiness),
          created: false,
        }
      }
    }

    const { error: cleanupError } = await admin
      .from('businesses')
      .delete()
      .eq('id', businessRow.id)
    if (cleanupError) {
      console.error(
        `[profile] cleanup business failed: ${cleanupError.code ?? 'UNKNOWN'}`,
      )
    }
    throw mapDatabaseError(profileError, 'Gagal membuat profil pengguna.')
  }

  return {
    profile: mapProfile({
      ...(profile as UserRow),
      business: businessRow,
    }),
    created: true,
  }
}
