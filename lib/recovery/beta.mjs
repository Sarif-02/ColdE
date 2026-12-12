import { createHash } from 'node:crypto'
import { checked, RequestError } from './result.mjs'

const day = 86400000
export const betaPlan = { id: 'beta', price: 0, campaigns: 1, emails: 0 }

// colde_campaign_limit may create a historical Starter trial when a campaign
// is inserted. That record alone must never unlock a provider or a worker.
export function entitlement(row) {
  if (!row || row.status === 'trialing' || !['beta', 'starter', 'growth', 'pro'].includes(row.plan))
    return { plan: null, status: 'pending', expires_at: null }
  const { plan, expires_at } = row
  const status = row.status === 'active' && !(Date.parse(expires_at) > Date.now())
    ? 'expired' : row.status
  return { plan, status, expires_at }
}

export async function subscriptionFor(db, id) {
  return entitlement(checked(await db.from('colde_subscriptions')
    .select('plan,status,expires_at').eq('user_id', id).maybeSingle()))
}

export async function requireAccess(db, id) {
  const sub = await subscriptionFor(db, id)
  if (sub.status !== 'active')
    throw new RequestError('Active access required. Open Billing to redeem a beta invitation or contact the administrator.', 403, { code: 'ACCESS_REQUIRED' })
  return sub.plan
}

export function taskMeter(kind, payload) {
  if (kind === 'discovery') return 'discovery'
  if (kind === 'portfolio_scan' || (kind === 'draft' && payload.emailType !== 'manual')) return 'ai'
  return null
}

export function quota(meter, env = process.env) {
  const value = meter === 'ai' ? env.BETA_AI_DAILY ?? '10' : env.BETA_DISCOVERY_DAILY ?? '20'
  return /^(0|[1-9]\d{0,2})$/.test(value) ? Number(value) : 0
}

const bucket = (id, meter, date) => [id, 'beta', meter, date].join(':')
const today = () => new Date().toISOString().slice(0, 10)

export async function reserveBeta(db, id, meter) {
  if (!meter) return
  const limit = quota(meter)
  if (!limit || !checked(await db.rpc('colde_rate', {
    p_bucket: bucket(id, meter, today()), p_max: limit, p_seconds: 86400,
  }))) {
    throw new RequestError(
      'Daily beta allowance reached for ' + (meter === 'ai' ? 'AI drafts and portfolio scans' : 'discovery pages') +
      '. Allowances reset at 00:00 UTC.', 429, { code: 'BETA_LIMIT' })
  }
}

export async function betaUsage(db, ids) {
  const date = today()
  const meters = ['ai', 'discovery']
  const keys = ids.flatMap(id => meters.map(m => bucket(id, m, date)))
  const rows = keys.length ? checked(await db.from('colde_rate_buckets')
    .select('bucket,hits').in('bucket', keys)) : []
  const counts = new Map(rows.map(row => [row.bucket, row.hits]))
  return Object.fromEntries(ids.map(id => [id, Object.fromEntries(meters.map(m => {
    const limit = quota(m)
    return [m, { used: Math.min(limit, counts.get(bucket(id, m, date)) || 0), limit }]
  }))]))
}

export function betaDays(days) {
  if (!Number.isInteger(days) || days < 1 || days > 365)
    throw new RequestError('Choose a beta duration between 1 and 365 days.')
  return days
}

export function inviteDigest(email, token, days) {
  return 'beta_invite:' + createHash('sha256')
    .update(JSON.stringify([email.trim().toLowerCase(), token, betaDays(days)])).digest('hex')
}

const changed = () => new RequestError('Access changed or is managed separately. Refresh before trying again.', 409)

export async function grantBeta(db, admin, id, days, fromInvite = false) {
  if (id === admin) throw new RequestError('You cannot grant yourself access.', 403)
  const update = { plan: 'beta', status: 'active', expires_at: new Date(Date.now() + betaDays(days) * day).toISOString() }
  const existing = checked(await db.from('colde_subscriptions')
    .select('plan,status,expires_at,customer_id,subscription_id,checkout_until')
    .eq('user_id', id).maybeSingle())
  // Do not replace owner, checkout, paid records, or a revoked grant with an old code.
  const trial = existing?.status === 'trialing' && existing.plan === 'starter'
  const managed = !fromInvite && existing?.plan === 'beta'
  if (existing && (existing.customer_id || existing.subscription_id || existing.checkout_until ||
    (!trial && !managed))) throw changed()

  checked(await db.from('colde_plans').upsert(betaPlan, { ignoreDuplicates: true }))
  const plan = checked(await db.from('colde_plans').select('*').eq('id', 'beta').single())
  if (!Object.entries(betaPlan).every(([key, value]) => plan[key] === value)) throw changed()
  const table = db.from('colde_subscriptions')
  const write = existing
    ? table.update(update).eq('user_id', id).eq('plan', existing.plan)
        .eq('status', existing.status).eq('expires_at', existing.expires_at)
        .is('subscription_id', null).is('customer_id', null).is('checkout_until', null)
    : table.insert({ user_id: id, ...update })
  if (!checked(await write.select('plan').maybeSingle())) throw changed()
  checked(await db.from('colde_audit').insert({
    user_id: id, action: fromInvite ? 'beta_redeemed' : 'beta_granted', record_id: admin,
  }))
  return update
}

export async function revokeBeta(db, admin, id) {
  if (id === admin) throw new RequestError('Another administrator must change your access.', 403)
  const row = checked(await db.from('colde_subscriptions')
    .update({ status: 'revoked', expires_at: new Date().toISOString() })
    .eq('plan', 'beta').eq('status', 'active').eq('user_id', id)
    .is('subscription_id', null).is('customer_id', null).is('checkout_until', null)
    .select('plan').maybeSingle())
  if (!row) throw changed()
  checked(await db.from('colde_audit').insert({ user_id: id, action: 'beta_revoked', record_id: admin }))
}
