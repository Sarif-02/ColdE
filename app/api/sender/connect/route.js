import {
  actor,
  checked,
  jsonBody,
  route,
  RequestError,
} from '@/lib/recovery/api'
import { saveSender, smtpTransport, loadSender } from '@/lib/recovery/sender'
import { emailAddress } from '@/lib/recovery/contacts.mjs'

export const GET = route(async () => {
  const { user, db } = await actor()
  const sender = checked(await db.from('colde_senders').select('provider,email').eq('user_id',user.id).maybeSingle())
  return { sender }
})

export const POST = route(async (request) => {
  const { user, db } = await actor('sender', 5)
  const input = await jsonBody(request, 8192)
  if (input.action === 'disconnect') {
    let revoked = false
    const current = checked(await db.from('colde_senders').select('user_id').eq('user_id',user.id).maybeSingle())
    const stored = current ? await loadSender(db,user.id) : null
    checked(
      await db.rpc('colde_forget_sender', {
        p_user: user.id,
        p_cipher: stored?.ciphertext || null,
      }),
    )
    if (stored?.provider === 'gmail') {
      const response = await fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        body: new URLSearchParams({ token: stored.secrets.refresh }),
        signal: AbortSignal.timeout(5000),
      }).catch(() => null)
      revoked = Boolean(response?.ok)
    }
    return {
      success: true,
      message:
        stored?.provider === 'gmail' && !revoked
          ? 'Disconnected locally. Remove ColdE in your Google account permissions.'
          : 'Sender disconnected.',
    }
  }
  if (!['connect', 'test'].includes(input.action))
    throw new RequestError('Unknown sender action.')
  let email
  try {
    email = emailAddress(input.senderEmail)
  } catch {
    throw new RequestError('Enter a valid sender email.')
  }
  const config = {
    host: String(input.smtpHost || '')
      .trim()
      .toLowerCase(),
    port: Number(input.smtpPort),
    user: String(input.smtpUser || '')
      .trim()
      .toLowerCase(),
    pass: input.smtpPass,
  }
  const transport = smtpTransport(config, email)
  try {
    await transport.verify()
  } catch {
    throw new RequestError(
      'SMTP verification failed. Check the mailbox and TLS configuration.',
      422,
    )
  }
  if (input.action === 'connect')
    await saveSender(db, user.id, email, 'smtp', config)
  return { success: true }
})
