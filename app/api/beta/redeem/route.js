import { actor, checked, jsonBody, RequestError, route } from '@/lib/recovery/api'
import { grantBeta, inviteDigest } from '@/lib/recovery/beta.mjs'

export const POST = route(async request => {
  const { db, user, profile } = await actor('beta_redeem', 8, 3600)
  if (!user.email || !user.email_confirmed_at || profile.role !== 'user')
    throw new RequestError('Sign in with the verified account that was invited.', 403)
  const { code } = await jsonBody(request, 1000)
  const invalid = () => new RequestError('Invitation expired, used or unavailable for this account.', 403)
  if (typeof code !== 'string' || !/^[1-9]\d{0,2}\.[\w-]{32}$/.test(code)) throw invalid()
  const [days, token] = code.split('.')
  // Atomic compare-and-set consumes the code before issuing access. Any
  // interrupted redemption needs an admin grant. A replay cannot restore it.
  const invite = checked(await db.from('colde_audit')
    .update({ action: 'beta_invite_consumed' })
    .eq('action', inviteDigest(user.email, token, Number(days)))
    .gt('happened_at', new Date(Date.now() - 7 * 86400000).toISOString())
    .select('user_id').maybeSingle())
  if (!invite) throw invalid()
  const issuer = checked(await db.from('profiles').select('role').eq('id', invite.user_id).maybeSingle())
  if (issuer?.role !== 'admin') throw invalid()
  return { subscription: await grantBeta(db, invite.user_id, user.id, Number(days), true) }
})
