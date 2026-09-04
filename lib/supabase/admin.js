import { createClient } from '@supabase/supabase-js'

// This client uses the service role key
// It bypasses RLS and can see ALL users data
// Only used in admin API routes — never expose to frontend
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  )
}