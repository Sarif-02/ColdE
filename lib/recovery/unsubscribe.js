import { createHmac } from 'node:crypto'
import { matchesSecret } from './security.mjs'
const sign = (id, email) =>
  createHmac('sha256', process.env.UNSUBSCRIBE_SECRET)
    .update(id + '\n' + email)
    .digest('base64url')
export function optoutUrl(id, email) {
  const url = new URL('/unsubscribe', process.env.NEXT_PUBLIC_APP_URL)
  url.searchParams.set(
    'token',
    Buffer.from(JSON.stringify([id, email, sign(id, email)])).toString(
      'base64url',
    ),
  )
  return url.href
}
export function optoutIdentity(token) {
  if (
    !process.env.UNSUBSCRIBE_SECRET ||
    typeof token !== 'string' ||
    token.length > 1024
  )
    return null
  try {
    const [id, email, sig] = JSON.parse(
      Buffer.from(token, 'base64url').toString(),
    )
    return typeof id === 'string' &&
      typeof email === 'string' &&
      matchesSecret(sig, sign(id, email))
      ? { id, email }
      : null
  } catch {
    return null
  }
}
