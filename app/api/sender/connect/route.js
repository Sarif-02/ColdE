import {
  actor,
  checked,
  jsonBody,
  route,
  RequestError,
} from '@/lib/recovery/api'
import { saveSender, smtpTransport, revokeGoogleSender } from '@/lib/recovery/sender'
import { gmailConfigured, requireSenderAccess } from '@/lib/recovery/sender-access.mjs'
import { replySyncEnabled, senderOptedIn } from '@/lib/recovery/replies.mjs'
import { decryptSender, senderKeyConfigured } from '@/lib/recovery/security.mjs'
import { subscriptionFor } from '@/lib/recovery/beta.mjs'
import { emailAddress } from '@/lib/recovery/contacts.mjs'

export const GET = route(async () => {
  const { user, db } = await actor()
  const row = checked(await db.from('colde_senders').select('provider,email,ciphertext').eq('user_id',user.id).maybeSingle())
  const sub = await subscriptionFor(db, user.id)
  const allowed = sub.status === 'active' && sub.plan !== 'beta'
  const gmail = allowed && gmailConfigured()
  const metadata = gmail && replySyncEnabled()
  let replySync = false
  if (metadata && row?.provider === 'gmail') {
    try {
      replySync = senderOptedIn({ provider: row.provider, secrets: decryptSender(user.id, row.ciphertext) })
    } catch {
      // A broken key must not prevent the user from removing a sender.
    }
  }
  return {
    sender: row && { email: row.email, provider: row.provider },
    allowed, gmail, metadata, replySync,
    smtp: allowed && senderKeyConfigured() && Boolean(process.env.SMTP_ALLOWED_HOSTS?.trim()),
  }
})

export const POST = route(async (request) => {
  const { user, db } = await actor('sender', 5)
  const input = await jsonBody(request, 8192)
  if (input.action === 'disconnect') {
    const stored = checked(await db.from('colde_senders').select('provider,ciphertext').eq('user_id',user.id).maybeSingle())
    if (stored) checked(
      await db.rpc('colde_forget_sender', {
        p_user: user.id,
        p_cipher: stored.ciphertext,
      }),
    )
    if (checked(await db.from('colde_senders').select('user_id').eq('user_id',user.id).maybeSingle()))
      throw new RequestError('The sender changed. Refresh Settings and try again.', 409)
    const revoked = await revokeGoogleSender(stored, user.id)
    return {
      success: true,
      message:
        !revoked
          ? 'Disconnected locally. Remove ColdE in your Google account permissions.'
          : 'Sender disconnected.',
    }
  }
  if (!['connect', 'test'].includes(input.action))
    throw new RequestError('Unknown sender action.')
  await requireSenderAccess(db, user.id)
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
