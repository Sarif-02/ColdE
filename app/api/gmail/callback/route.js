import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { actor } from '@/lib/recovery/api'
import { matchesSecret } from '@/lib/recovery/security.mjs'
import { saveSender } from '@/lib/recovery/sender'
import { emailAddress } from '@/lib/recovery/contacts.mjs'
import { metadataScope, replySyncEnabled } from '@/lib/recovery/replies.mjs'
import { gmailConfigured, requireSenderAccess } from '@/lib/recovery/sender-access.mjs'

export async function GET(request) {
  const origin = process.env.NEXT_PUBLIC_APP_URL,
    params = new URL(request.url).searchParams
  const redirect = (query) =>
    NextResponse.redirect(
      new URL('/dashboard/settings?' + query, origin || request.url),
    )
  const jar = await cookies()
  const state = jar.get('colde_sender_state')?.value
  jar.set('colde_sender_state', '', { path: '/api/gmail/callback', maxAge: 0 })
  try {
    const { user, db } = await actor('gmail_callback', 10)
    if (
      !params.get('state') ||
      !matchesSecret(state, user.id + '.' + params.get('state'))
    )
      return redirect('error=gmail_state')
    if (params.has('error') || !params.get('code'))
      return redirect('error=gmail_denied')
    await requireSenderAccess(db, user.id)
    const replies = params.get('state').startsWith('replies.')
    if (!gmailConfigured() || (replies && !replySyncEnabled()))
      return redirect('error=gmail_config')
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      redirect: 'error',
      body: new URLSearchParams({
        code: params.get('code'),
        redirect_uri: new URL('/api/gmail/callback', origin).href,
        grant_type: 'authorization_code',
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
      }),
      signal: AbortSignal.timeout(8000),
    })
    const data = await res.json()
    if (
      !res.ok ||
      !data.refresh_token ||
      !data.access_token ||
      !data.scope
        ?.split(' ')
        .includes('https://www.googleapis.com/auth/gmail.send')
    )
      return redirect('error=gmail_token_failed')
    const me = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + data.access_token },
      signal: AbortSignal.timeout(7000),
    })
    if (!me.ok) return redirect('error=gmail_profile_failed')
    const identity = await me.json()
    if (!identity.verified_email) return redirect('error=gmail_profile_failed')
    await saveSender(db, user.id, emailAddress(identity.email), 'gmail', {
      access: data.access_token,
      refresh: data.refresh_token,
      expires: Date.now() + data.expires_in * 1000,
      scope: data.scope,
      replySync: replies && data.scope.split(' ').includes(metadataScope),
    })
    return redirect('connected=success')
  } catch (error) {
    console.warn('ColdE Gmail callback failed', { code:error.code, databaseCode:error.cause?.code })
    return redirect(error.code==='DATABASE_MIGRATION_REQUIRED' ? 'error=gmail_schema' : 'error=gmail_save_failed')
  }
}
