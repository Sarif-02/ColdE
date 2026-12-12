import nodemailer from 'nodemailer'
import { encryptSender, decryptSender } from './security.mjs'
import { checked, RequestError } from './result.mjs'

export async function saveSender(db, id, email, provider, secrets) {
  checked(
    await db.rpc('colde_save_sender', {
      p_user: id,
      p_email: email,
      p_provider: provider,
      p_cipher: encryptSender(id, secrets),
    }),
  )
}
export async function loadSender(db, id) {
  const row = checked(
    await db
      .from('colde_senders')
      .select('email,provider,ciphertext,updated_at')
      .eq('user_id', id)
      .maybeSingle(),
  )
  if (!row) throw new RequestError('Reconnect your sender in Settings.', 409)
  return { ...row, secrets: decryptSender(id, row.ciphertext) }
}
// Local erasure must succeed even when the token cannot be decrypted or revoked.
export async function revokeGoogleSender(row, userId) {
  if (row?.provider !== 'gmail') return true
  try {
    const { refresh } = decryptSender(userId, row.ciphertext)
    if (!refresh) return false
    const response = await fetch('https://oauth2.googleapis.com/revoke', {
      method: 'POST',
      redirect: 'error',
      body: new URLSearchParams({ token: refresh }),
      signal: AbortSignal.timeout(5000),
    })
    return response.ok
  } catch {
    return false
  }
}
export function smtpTransport(config, email) {
  const allowed = (process.env.SMTP_ALLOWED_HOSTS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
  if (
    !allowed.includes(config.host) ||
    ![465, 587].includes(config.port) ||
    email !== config.user ||
    !config.pass
  )
    throw new RequestError(
      'Use an approved SMTP host, a TLS port and the authenticated mailbox.',
    )
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: true,
    auth: { user: email, pass: config.pass },
    connectionTimeout: 7000,
    greetingTimeout: 7000,
    socketTimeout: 12000,
  })
}
export async function accessToken(db, id, sender, refresh = false) {
  const s = sender.secrets
  if (!refresh && s.expires > Date.now() + 60000) return s.access
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    redirect: 'error',
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: s.refresh,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    signal: AbortSignal.timeout(7000),
  })
  const data = await res.json()
  if (!res.ok || !data.access_token) {
    if (data.error === 'invalid_grant')
      checked(
        await db.rpc('colde_forget_sender', {
          p_user: id,
          p_cipher: sender.ciphertext,
        }),
      )
    throw new RequestError(
      'Gmail authorization unavailable. Reconnect in Settings.',
      409,
      {
        code:
          data.error === 'invalid_grant'
            ? 'sender_token_expired'
            : 'sender_refresh_failed',
      },
    )
  }
  const next = {
    ...s,
    access: data.access_token,
    refresh: data.refresh_token || s.refresh,
    expires: Date.now() + 1000 * data.expires_in,
  }
  const rows = checked(
    await db
      .from('colde_senders')
      .update({ ciphertext: encryptSender(id, next) })
      .eq('user_id', id)
      .eq('ciphertext', sender.ciphertext)
      .select('user_id'),
  )
  if (!rows.length)
    throw new RequestError('Sender changed during refresh. Retry later.', 409)
  return next.access
}
export async function prepareDelivery(db, job, refreshGmail = false) {
  const sender = await loadSender(db, job.user_id)
  const envelope = {
    from: sender.email,
    to: job.email,
    subject: job.subject,
    text: job.body,
    disableFileAccess: true,
    disableUrlAccess: true,
  }
  if (sender.provider === 'smtp' && !refreshGmail) {
    const transport = smtpTransport(sender.secrets, sender.email)
    return async () => {
      const result = await transport.sendMail(envelope)
      return { message: result.messageId, thread: null }
    }
  }
  if (
    sender.provider !== 'gmail' ||
    !sender.secrets.scope
      ?.split(' ')
      .includes('https://www.googleapis.com/auth/gmail.send')
  )
    throw new RequestError('Sender is missing permission to send.', 409, {
      code: 'sender_scope_missing',
    })
  const token = await accessToken(db, job.user_id, sender, refreshGmail)
  const message = await nodemailer
    .createTransport({
      streamTransport: true,
      buffer: true,
      newline: 'windows',
    })
    .sendMail(envelope)
  return async () => {
    const res = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        redirect: 'error',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: message.message.toString('base64url') }),
        signal: AbortSignal.timeout(10000),
      },
    )
    if ([400, 401, 403, 429].includes(res.status)) {
      const reasons = {
        400: 'delivery_rejected',
        401: 'sender_token_expired',
        403: 'sender_provider_restricted',
        429: 'sender_quota_reached',
      }
      throw new RequestError('Gmail rejected the message.', res.status, {
        code: reasons[res.status],
      })
    }
    if (!res.ok) throw new Error('Provider did not confirm delivery')
    const data = await res.json()
    if (!data.id) throw new Error('Missing provider receipt')
    return { message: data.id, thread: data.threadId || null }
  }
}
