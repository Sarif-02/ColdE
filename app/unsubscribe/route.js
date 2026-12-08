import { optoutIdentity } from '@/lib/recovery/unsubscribe'
import { createAdminClient } from '@/lib/supabase/admin'
export async function GET(request) {
  const token = new URL(request.url).searchParams.get('token')
  if (!optoutIdentity(token))
    return new Response('Invalid unsubscribe link.', { status: 400 })
  return new Response(
    '<!doctype html><html lang="en"><title>Unsubscribe from this sender</title><main><h1>Unsubscribe from this sender</h1><form method="post"><button>Confirm unsubscribe</button></form></main></html>',
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'no-store',
      },
    },
  )
}
export async function POST(request) {
  const recipient = optoutIdentity(
    new URL(request.url).searchParams.get('token'),
  )
  if (!recipient) return new Response('Invalid link.', { status: 400 })
  const { error } = await createAdminClient().rpc('colde_suppress', {
    p_user: recipient.id,
    p_email: recipient.email,
    p_reason: 'unsubscribed',
  })
  return new Response(
    error
      ? 'Unable to save your preference. Please retry.'
      : 'You have unsubscribed from this sender.',
    { status: error ? 503 : 200 },
  )
}
