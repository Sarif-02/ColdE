import { actor, checked, RequestError, route } from '@/lib/recovery/api'
import { betaUsage, subscriptionFor } from '@/lib/recovery/beta.mjs'
import plans from '@/lib/recovery/plans.json'

export const GET = route(async () => {
  const { db, user } = await actor('access_status', 60)
  const subscription = await subscriptionFor(db, user.id)
  const access = subscription.status === 'active'
  const beta = subscription.plan === 'beta' ? (await betaUsage(db, [user.id]))[user.id] : null
  const ownerTest = subscription.plan === 'starter' &&
    checked(await db.rpc('colde_workspace_pipeline', { p_user: user.id })).owner_test
  return { subscription, plans, ownerTest, access, beta }
})

export const POST = route(async () => {
  await actor('billing', 6)
  throw new RequestError('Paid plans are unavailable. Redeem an invitation for free beta access.', 403)
})
