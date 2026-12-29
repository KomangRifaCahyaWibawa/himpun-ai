import { z } from 'zod'

const optionalNonEmpty = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().min(1).optional(),
)

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CLIENT_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
  SUPABASE_URL: z.string().trim().url(),
  SUPABASE_ANON_KEY: optionalNonEmpty,
  SUPABASE_PUBLISHABLE_KEY: optionalNonEmpty,
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(1),
  GEMINI_API_KEY: z.string().trim().min(1, 'GEMINI_API_KEY wajib diisi'),
  GEMINI_MODEL: z.string().trim().min(1, 'GEMINI_MODEL wajib diisi'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  const fields = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ')
  // Never print environment values: they may contain secrets.
  throw new Error(`Konfigurasi environment tidak valid: ${fields}`)
}

const anonKey =
  parsed.data.SUPABASE_ANON_KEY ?? parsed.data.SUPABASE_PUBLISHABLE_KEY

if (!anonKey) {
  throw new Error(
    'Konfigurasi environment tidak valid: SUPABASE_ANON_KEY atau SUPABASE_PUBLISHABLE_KEY wajib diisi',
  )
}

export const env = {
  port: parsed.data.PORT,
  clientOrigin: parsed.data.CLIENT_ORIGIN,
  supabaseUrl: parsed.data.SUPABASE_URL.replace(/\/+$/, ''),
  supabaseAnonKey: anonKey,
  supabaseServiceRoleKey: parsed.data.SUPABASE_SERVICE_ROLE_KEY,
  geminiApiKey: parsed.data.GEMINI_API_KEY,
  geminiModel: parsed.data.GEMINI_MODEL,
} as const
