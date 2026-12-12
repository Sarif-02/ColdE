import { requireAccess } from './beta.mjs'
import { RequestError } from './result.mjs'
import { senderKeyConfigured } from './security.mjs'

export function gmailConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_APP_URL && process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET && senderKeyConfigured())
}

export async function requireSenderAccess(db, userId) {
  if (await requireAccess(db, userId) === 'beta')
    throw new RequestError('Mailbox connections are unavailable in the discovery beta.', 403)
}
