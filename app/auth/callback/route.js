import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// This handles the redirect after Google OAuth
// or email verification link is clicked
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()

    // Exchange the code for a session
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      // Success — redirect to dashboard
      return NextResponse.redirect(`${origin}/dashboard`)
    }
  }

  // Something went wrong — redirect to login
  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}