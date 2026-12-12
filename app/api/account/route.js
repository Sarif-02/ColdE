import {
  actor,
  checked,
  jsonBody,
  RequestError,
  route,
} from '@/lib/recovery/api'
import { createClient } from '@supabase/supabase-js'
import { createClient as createSession } from '@/lib/supabase/server'
import { revokeGoogleSender } from '@/lib/recovery/sender'
export const DELETE = route(async (request) => {
  const { db, user } = await actor('erase_account', 3, 3600)
  const { password, confirmation } = await jsonBody(request, 3000)
  if (confirmation !== 'DELETE')
    throw new RequestError('Type DELETE to confirm.')
  if (password) {
    if (typeof password !== 'string')
      throw new RequestError('Invalid password.')
    const session = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
    const { data, error } = await session.auth.signInWithPassword({
      email: user.email,
      password,
    })
    if (error || data.user?.id !== user.id)
      throw new RequestError('Recent password verification required.', 403)
  } else {
    const session = await createSession()
    const { data } = await session.auth.getClaims()
    const now = Date.now() / 1000,
      claims = data?.claims
    if (
      claims?.sub !== user.id ||
      !claims.amr?.some(
        (a) =>
          a.method === 'oauth' && a.timestamp <= now && a.timestamp > now - 300,
      )
    )
      throw new RequestError(
        'Sign in again with Google or verify your current password.',
        403,
      )
  }
  const sub = checked(
    await db
      .from('colde_subscriptions')
      .select('subscription_id,status')
      .eq('user_id', user.id)
      .maybeSingle(),
  )
  if (
    sub?.subscription_id &&
    !['canceled', 'incomplete_expired'].includes(sub.status)
  )
    throw new RequestError(
      'Cancel your subscription through the billing portal before deleting this account.',
      409,
    )
  const unresolved = await db
    .from('colde_jobs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .in('status', ['leased', 'dispatching', 'uncertain'])
  checked(unresolved)
  if (unresolved.count)
    throw new RequestError(
      'Resolve outstanding deliveries before deleting this account.',
      409,
    )
  const sender = checked(await db.from('colde_senders').select('provider,ciphertext')
    .eq('user_id', user.id).maybeSingle())
  const result = await db.auth.admin.deleteUser(user.id)
  if (result.error)
    throw new RequestError(
      'Account deletion failed. Contact the workspace administrator.',
      503,
    )
  return { deleted: true, googleRemovalRequired: !(await revokeGoogleSender(sender, user.id)) }
})
