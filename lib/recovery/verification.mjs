import { RequestError } from './result.mjs'
import { emailAddress } from './contacts.mjs'

const day = 86400000
const verdicts = ['provider_valid', 'undeliverable', 'risky', 'catch_all', 'unknown']
export function verificationStatus(check, now = Date.now()) {
  if (!check) return 'not_verified'
  const time = Date.parse(check.checked_at)
  if (!(time > now - 30 * day && time <= now) || !verdicts.includes(check.status)) return 'expired'
  return check.status
}

export function validationAddress(contact) {
  const now = Date.now()
  const reviewed = Date.parse(contact?.reviewed_at)
  if (
    !contact?.permission?.trim() ||
    contact.kind !== 'general' ||
    contact.suppressed ||
    !(reviewed > now - 180 * day && reviewed <= now)
  )
    throw new RequestError('A current authorized general business contact is required.', 422)
  try {
    const email = emailAddress(contact.email)
    const [local, domain] = email.split('@')
    if (local.length > 64 || local.startsWith('.') || local.endsWith('.') ||
      domain.split('.').some(label => label.length > 63 || label.startsWith('-') || label.endsWith('-')))
      throw Error()
    return email
  } catch {
    throw new RequestError('Correct the mailbox syntax before validation.', 422)
  }
}

const sendgrid = {
  name: 'SendGrid',
  perSecond: 7,
  defaultDaily: 50,
  call: (email, key, request) => request('https://api.sendgrid.com/v3/validations/email', {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  }),
  verdict({ result }, email) {
    if (result?.email && result.email.toLowerCase() !== email) throw Error()
    switch (result?.verdict) {
      case 'Valid': return 'provider_valid'
      case 'Risky': return 'risky'
      case 'Invalid': return 'undeliverable'
      default: throw Error()
    }
  },
}

const zerobounce = {
  name: 'ZeroBounce',
  perSecond: 1,
  defaultDaily: 3,
  call: (email, key, request) => request('https://api-eu.zerobounce.net/v2/validate', {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(14000),
    body: new URLSearchParams({ email, api_key: key, timeout: '10', activity_data: 'false', verify_plus: 'false' }),
  }),
  verdict({ address, status, sub_status, catchall_domain, error }, email) {
    if (error || address?.toLowerCase() !== email) throw Error()
    switch (status) {
      case 'valid':
        if (catchall_domain === true || catchall_domain === 'true' ||
          ['accept_all', 'role_based_catch_all'].includes(sub_status)) return 'catch_all'
        return 'provider_valid'
      case 'invalid': return 'undeliverable'
      case 'catch-all': return 'catch_all'
      case 'unknown': return 'unknown'
      case 'spamtrap':
      case 'abuse':
      case 'do_not_mail': return 'risky'
      default: throw Error()
    }
  },
}

// Server only. Never serialize the configuration or switch processors on an error.
export function configuredValidator(userId, env = process.env) {
  const id = env.MAILBOX_VALIDATION_PROVIDER || 'sendgrid'
  let adapter, key
  if (id === 'sendgrid') {
    adapter = sendgrid
    key = env.SENDGRID_VALIDATION_API_KEY
  } else if (id === 'zerobounce' && userId && userId === env.ZEROBOUNCE_OPERATOR_ID) {
    // Standard ZeroBounce terms limit usage to the operator's own internal business.
    adapter = zerobounce
    key = env.ZEROBOUNCE_API_KEY
  }
  if (!key?.trim()) return null
  const daily = Number(env.MAILBOX_VALIDATION_DAILY_MAX || adapter.defaultDaily)
  if (!Number.isSafeInteger(daily) || daily < 1 || daily > 10000) return null
  return { ...adapter, key: key.trim(), daily, id }
}

// Risk labels never update recipient eligibility or communication consent.
export async function assessMailbox(contact, provider, request = fetch) {
  const email = validationAddress(contact)
  const adapter = typeof provider === 'string' ? { ...sendgrid, key: provider } : provider
  if (!adapter?.key) throw new RequestError('Email validation is unavailable.', 409)
  try {
    const response = await adapter.call(email, adapter.key, request)
    if (response.status === 429) throw new RequestError('Provider limit reached. Try again later.', 429)
    if (!response.ok) throw Error()
    return adapter.verdict(await response.json(), email)
  } catch (error) {
    if (error instanceof RequestError) throw error
    throw new RequestError('Mailbox check failed. Check provider access and available credits.', 502)
  }
}
