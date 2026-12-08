import { createAdminClient } from '@/lib/supabase/admin'
import { checked, RequestError, route } from '@/lib/recovery/api'
import { cronAuthorized } from '@/lib/recovery/security.mjs'
import { workOne } from '@/lib/recovery/worker'

export const GET = route(async (request) => {
  if (!cronAuthorized(request))
    throw new RequestError('Scheduler authorization required.', 401)
  const dry = new URL(request.url).searchParams.get('dry_run') === '1'
  const db = createAdminClient()
  const started = Date.now(),
    results = []
  const campaigns = checked(await db.rpc('colde_due', { p_max: 20 }))
  const direct = checked(await db.rpc('colde_direct_due', { p_max: 5 }))
  const targets = [
    ...campaigns.map((c) => ({ user: c.user_id, campaign: c })),
    ...direct.map((d) => ({ user: d.user_id, campaign: null })),
  ]
  // Interleave direct delivery so a long campaign backlog cannot starve it.
  if (direct.length) targets.unshift(targets.splice(campaigns.length, 1)[0])
  for (let index = 0; index < targets.length && index < 30; index++) {
    if (Date.now() - started > 18000) break
    const { user, campaign } = targets[index]
    const reason = await workOne(db, user, campaign, dry)
    if (!dry && campaign)
      checked(
        await db
          .from('campaign_runs')
          .insert({
            user_id: user,
            campaign_id: campaign.id,
            reason,
            processed: reason === 'sent' ? 1 : 0,
          }),
      )
    if (!dry && !campaign)
      checked(
        await db
          .from('colde_ticks')
          .upsert({ user_id: user, ran_at: new Date().toISOString() }),
      )
    // Give the other workspaces a turn before consuming another ready message.
    if (!dry && reason === 'sent') targets.push({ user, campaign })
    results.push({ campaign_id: campaign?.id || null, reason })
  }
  if (!dry) checked(await db.from('colde_worker_health').upsert({
    worker: 'scheduler', ran_at: new Date().toISOString(), processed: results.length,
  }))
  return {
    dry_run: dry,
    checked: results.length,
    sent: results.filter((r) => r.reason === 'sent').length,
    results,
  }
})
