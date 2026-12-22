import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from './env.js'

const baseAuthOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
} as const

// Used to verify JWT access tokens with Supabase Auth.
export const authClient = createClient(
  env.supabaseUrl,
  env.supabaseAnonKey,
  baseAuthOptions,
)

let adminClient: SupabaseClient | undefined

// Service role bypasses RLS. Only use it after backend authentication and
// explicit ownership/participation checks, and never send it to the client.
export function getAdminClient(): SupabaseClient {
  adminClient ??= createClient(
    env.supabaseUrl,
    env.supabaseServiceRoleKey,
    baseAuthOptions,
  )
  return adminClient
}

// Request-scoped client: anon key + user JWT so PostgREST enforces RLS.
export function createUserClient(accessToken: string): SupabaseClient {
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    ...baseAuthOptions,
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  })
}
