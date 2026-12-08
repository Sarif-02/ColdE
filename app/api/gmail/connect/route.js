import { NextResponse } from 'next/server'
import { senderKeyConfigured } from '@/lib/recovery/security.mjs'
import { randomBytes } from 'node:crypto'
import { createClient } from '@/lib/supabase/server'

export async function GET(request) {
  const client = await createClient()
  const {
    data: { user },
  } = await client.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/login', request.url))
  const origin = process.env.NEXT_PUBLIC_APP_URL
  if (
    !origin ||
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET ||
    !senderKeyConfigured()
  )
    return NextResponse.redirect(
      new URL('/dashboard/settings?error=gmail_config', request.url),
    )
  const state = randomBytes(32).toString('base64url')
  const scopes = [
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/userinfo.email',
  ]
  if (process.env.GMAIL_REPLY_SYNC === 'true')
    scopes.push('https://www.googleapis.com/auth/gmail.metadata')
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: new URL('/api/gmail/callback', origin).href,
    response_type: 'code',
    scope: scopes.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    state,
  })
  const res = NextResponse.redirect(
    'https://accounts.google.com/o/oauth2/v2/auth?' + params,
  )
  res.cookies.set('colde_sender_state', user.id + '.' + state, {
    path: '/api/gmail/callback',
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https:'),
    maxAge: 600,
  })
  return res
}
