import { NextResponse } from 'next/server'
import { gmailConfigured, requireSenderAccess } from '@/lib/recovery/sender-access.mjs'
import { metadataScope, replySyncEnabled } from '@/lib/recovery/replies.mjs'
import { randomBytes } from 'node:crypto'
import { actor } from '@/lib/recovery/api'

export async function GET(request) {
  let userId
  try {
    const { user, db } = await actor('gmail_connect', 5)
    await requireSenderAccess(db, user.id)
    userId = user.id
  } catch (error) {
    return NextResponse.redirect(new URL(error.status === 401 ? '/login' : '/dashboard/settings?error=gmail_access', request.url))
  }
  const origin = process.env.NEXT_PUBLIC_APP_URL
  if (!gmailConfigured())
    return NextResponse.redirect(
      new URL('/dashboard/settings?error=gmail_config', request.url),
    )
  const replies = replySyncEnabled() && new URL(request.url).searchParams.get('replies') === '1'
  const state = (replies ? 'replies.' : 'send.') + randomBytes(32).toString('base64url')
  const scopes = [
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/userinfo.email',
  ]
  if (replies) scopes.push(metadataScope)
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
  res.cookies.set('colde_sender_state', userId + '.' + state, {
    path: '/api/gmail/callback',
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https:'),
    maxAge: 600,
  })
  return res
}
