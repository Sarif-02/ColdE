import {
  timingSafeEqual,
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from 'node:crypto'

export function matchesSecret(actual, expected) {
  if (!actual || !expected) return false
  const digest = (value) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(actual), digest(expected))
}
export function cronAuthorized(request, secret = process.env.CRON_SECRET) {
  return (
    Boolean(secret?.trim()) &&
    matchesSecret(request.headers.get('authorization'), 'Bearer ' + secret)
  )
}
export function senderKeyConfigured() {
  return Buffer.from(process.env.SENDER_ENCRYPTION_KEY || '', 'base64').length === 32
}
function key() {
  const bytes = Buffer.from(process.env.SENDER_ENCRYPTION_KEY || '', 'base64')
  if (bytes.length !== 32) throw new Error('Configure SENDER_ENCRYPTION_KEY')
  return bytes
}
export function encryptSender(userId, data) {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), nonce)
  cipher.setAAD(Buffer.from(userId))
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(data)),
    cipher.final(),
  ])
  return [nonce, cipher.getAuthTag(), ciphertext]
    .map((v) => v.toString('base64url'))
    .join('.')
}
export function decryptSender(userId, value) {
  const [nonce, tag, ciphertext] = value
    .split('.')
    .map((v) => Buffer.from(v, 'base64url'))
  const cipher = createDecipheriv('aes-256-gcm', key(), nonce)
  cipher.setAAD(Buffer.from(userId))
  cipher.setAuthTag(tag)
  return JSON.parse(
    Buffer.concat([cipher.update(ciphertext), cipher.final()]).toString(),
  )
}
