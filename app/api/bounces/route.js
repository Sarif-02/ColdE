import { createAdminClient } from '@/lib/supabase/admin'
import { validRelayEvent } from '@/lib/recovery/events.mjs'
import { emailAddress } from '@/lib/recovery/contacts.mjs'
export async function POST(request) {
  if (!process.env.BOUNCE_RELAY_SECRET)
    return Response.json(
      { error: 'Bounce relay unconfigured.' },
      { status: 503 },
    )
  const reader = request.body?.getReader(),
    parts = []
  let bytes = 0
  if (!reader) return Response.json({ error: 'Missing body.' }, { status: 400 })
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.length
    if (bytes > 8000) {
      await reader.cancel()
      return Response.json({ error: 'Event too large.' }, { status: 413 })
    }
    parts.push(value)
  }
  const raw = Buffer.concat(parts).toString()
  if (
    !validRelayEvent(
      raw,
      request.headers.get('x-colde-time'),
      request.headers.get('x-colde-signature'),
      process.env.BOUNCE_RELAY_SECRET,
    )
  )
    return Response.json({ error: 'Invalid relay signature.' }, { status: 401 })
  let event
  try {
    event = JSON.parse(raw)
    event.email = emailAddress(event.email)
    if (
      !/^5\.\d{1,3}\.\d{1,3}$/.test(event.dsn_status) ||
      !event.message_id ||
      !event.event_id ||
      !event.user_id
    )
      throw Error()
  } catch {
    return Response.json(
      { error: 'A permanent DSN and message identifiers are required.' },
      { status: 422 },
    )
  }
  const { data, error } = await createAdminClient().rpc('colde_bounce', {
    p_event: event.event_id,
    p_user: event.user_id,
    p_message: event.message_id,
    p_email: event.email,
  })
  return Response.json(
    error ? { error: 'Storage temporarily unavailable.' } : { matched: data },
    { status: error ? 503 : 200 },
  )
}
