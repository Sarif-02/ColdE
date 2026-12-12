import { randomBytes } from 'node:crypto'
import { actor, checked, jsonBody, RequestError, route } from '@/lib/recovery/api'
import { betaDays, betaUsage, entitlement, grantBeta, inviteDigest, revokeBeta } from '@/lib/recovery/beta.mjs'
import { emailAddress } from '@/lib/recovery/contacts.mjs'

async function administrator() {
  const ctx = await actor('admin_beta', 30)
  if (ctx.profile.role !== 'admin' || !ctx.user.email_confirmed_at || !ctx.user.email)
    throw new RequestError('Verified administrator access required.', 403)
  return ctx
}

export const GET = route(async request => {
  const { db, user } = await administrator()
  const page = Number(new URL(request.url).searchParams.get('page') ?? 0)
  if (!Number.isInteger(page) || page < 0 || page > 100000)
    throw new RequestError('Invalid page.')
  const profiles = checked(await db.from('profiles').select('id,email,role')
    .order('created_at', { ascending: false }).order('id').range(page * 25, page * 25 + 25))
  const visible = profiles.slice(0, 25)
  const ids = visible.map(p => p.id)
  const subscriptions = ids.length ? checked(await db.from('colde_subscriptions')
    .select('user_id,plan,status,expires_at').in('user_id', ids)) : []
  const usage = await betaUsage(db, ids)
  const invites = checked(await db.from('colde_audit').select('record_id,happened_at')
    .eq('user_id', user.id).like('action', 'beta_invite:%')
    .gt('happened_at', new Date(Date.now() - 7 * 86400000).toISOString())
    .order('id', { ascending: false }).limit(100))
  return {
    invites, hasMore: profiles.length > 25,
    users: visible.map(p => ({
      ...p, subscription: entitlement(subscriptions.find(s => s.user_id === p.id)),
      usage: usage[p.id], self: p.id === user.id,
    })),
  }
})

export const POST = route(async request => {
  const { db, user } = await administrator()
  const { action, email, id, days } = await jsonBody(request, 2000)
  if (action === 'invite') {
    if (typeof email !== 'string') throw new RequestError('Enter a valid email address.')
    let address
    try { address = emailAddress(email) }
    catch { throw new RequestError('Enter a valid email address.') }
    if (address === user.email.toLowerCase()) throw new RequestError('You cannot invite yourself.', 403)
    const token = randomBytes(24).toString('base64url')
    const reference = crypto.randomUUID()
    checked(await db.from('colde_audit').insert({
      user_id: user.id, record_id: reference, action: inviteDigest(address, token, days),
    }))
    return { code: betaDays(days) + '.' + token, reference }
  }
  if (typeof id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))
    throw new RequestError('Choose an account or invitation.')
  if (action === 'cancel') {
    const result = checked(await db.from('colde_audit').update({ action: 'beta_invite_cancelled' })
      .eq('record_id', id).eq('user_id', user.id).like('action', 'beta_invite:%').select('id').maybeSingle())
    if (!result) throw new RequestError('Invitation unavailable. Check current access.', 409)
  } else if (action === 'revoke') {
    await revokeBeta(db, user.id, id)
  } else if (action === 'grant') {
    const profile = checked(await db.from('profiles').select('role,email').eq('id', id).maybeSingle())
    if (!profile || profile.role !== 'user' || !profile.email)
      throw new RequestError('Only ordinary user accounts can receive beta access.', 403)
    const account = checked(await db.auth.admin.getUserById(id)).user
    if (!account.email_confirmed_at || account.email?.toLowerCase() !== profile.email.toLowerCase())
      throw new RequestError('Verify the current account email before granting access.', 409)
    await grantBeta(db, user.id, id, days)
  } else throw new RequestError('Unknown beta action.')
  return { updated: true }
})
