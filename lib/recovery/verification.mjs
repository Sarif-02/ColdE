import { RequestError } from './result.mjs'
import { emailAddress } from './contacts.mjs'

export function verificationStatus(check, now = Date.now()) {
  if (!check) return 'not_verified'
  if (!(Date.parse(check.checked_at) > now - 30 * 86400000)) return 'expired'
  return check.status
}

// Provider risk labels never update recipient eligibility or communication consent.
export async function assessMailbox(contact, key, request = fetch) {
  if (
    !contact?.permission?.trim() ||
    contact.kind !== 'general' ||
    contact.suppressed ||
    !(Date.parse(contact.reviewed_at) > Date.now() - 180 * 86400000)
  )
    throw new RequestError('A current authorized general business contact is required.', 422)
  if (!key) throw new RequestError('Email validation is unavailable.', 409)
  const email = emailAddress(contact.email)
  const response = await request('https://api.sendgrid.com/v3/validations/email', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (!response.ok)
    throw new RequestError('Validation failed. Check the provider account.', 502)
  const { result } = await response.json()
  switch (result?.verdict) {
    case 'Valid':
      return 'provider_valid'
    case 'Risky':
      return 'risky'
    case 'Invalid':
      return 'undeliverable'
    default:
      return 'unknown'
  }
}
