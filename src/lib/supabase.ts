import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"

const rawUrl = import.meta.env.VITE_SUPABASE_URL
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY

function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false
  try {
    const u = new URL(value)
    return u.protocol === "http:" || u.protocol === "https:"
  } catch {
    return false
  }
}

const hasRealConfig = isValidHttpUrl(rawUrl) && !!rawKey

if (!hasRealConfig) {
  console.warn(
    "[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing or " +
      "placeholders. Using a stub client; auth and data reads will fail " +
      "until you fill in .env.local.",
  )
}

// Use valid-looking fallbacks so createClient() doesn't throw during scaffold.
const supabaseUrl = hasRealConfig ? (rawUrl as string) : "https://placeholder.supabase.co"
const supabaseAnonKey = hasRealConfig ? (rawKey as string) : "placeholder-anon-key"

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export const isSupabaseConfigured = hasRealConfig
