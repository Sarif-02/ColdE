import plans from '@/lib/recovery/plans.json'
import { actor, checked, route, markets } from '@/lib/recovery/api'
import { evaluateSchedule, nextWindowTick } from '@/lib/recovery/schedule.mjs'
import { workOne } from '@/lib/recovery/worker'

export const GET = route(async (request) => {
  const { db, user } = await actor()
  const dry = new URL(request.url).searchParams.get('dry_run') === '1'
  const owner = (table, columns) =>
    db.from(table).select(columns).eq('user_id', user.id)
  const [campaigns, runs, jobs, stats, sender, usage, sub, tasks, regions, pipeline, tests] =
    await Promise.all([
      owner('campaigns', '*')
        .order('created_at', { ascending: false })
        .limit(100),
      db.rpc('colde_workspace_health', { p_user: user.id }),
      db.rpc('colde_job_counts', { p_user: user.id }),
      db.rpc('colde_diagnostics', { p_user: user.id, p_markets: markets() }),
      owner('colde_senders', 'provider').maybeSingle(),
      db
        .from('colde_usage')
        .select('job_id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte(
          'reserved_at',
          new Date().toISOString().slice(0, 7) + '-01T00:00:00Z',
        ),
      owner('colde_subscriptions', 'plan,status,expires_at').maybeSingle(),
      owner('colde_tasks', 'id,kind,status,reason,created_at')
        .order('created_at', { ascending: false })
        .limit(10),
      db.from('colde_overture_regions').select('release').eq('active', true).limit(1),
      db.rpc('colde_workspace_pipeline', { p_user: user.id }),
      db.from('colde_contacts').select('id', { count: 'exact', head: true })
        .eq('user_id', user.id).eq('country', 'ZZ'),
    ])
  const problems = []
  function read(section, response) {
    try {
      return checked(response)
    } catch (e) {
      problems.push({ section, code: e.code, message: e.message })
      console.warn('ColdE health read failed', {
        section,
        databaseCode: e.cause?.code,
      })
      return null
    }
  }
  const rows = read('Campaigns', campaigns),
    history = read('Workspace history', runs),
    counts = read('Message queue', jobs),
    diagnostics = read('Worker and contact diagnostics', stats),
    mailbox = read('Sender', sender),
    recent = read('Tasks', tasks)
  read('Mailbox tests', tests)
  if (diagnostics && tests.count != null)
    diagnostics.contacts = Math.max(0, diagnostics.contacts - tests.count)
  let subscription = read('Subscription', sub)
  if (!sub.error && !subscription && Number.isFinite(Date.parse(user.created_at))) {
    // colde_trial uses the Auth signup date when a legacy account first needs a plan.
    const end = Date.parse(user.created_at) + 14 * 86400000
    subscription = {
      plan: 'starter',
      status: end > Date.now() ? 'trialing' : 'expired',
      expires_at: new Date(end).toISOString(),
    }
  }
  read('Usage', usage)
  const missing = [
    'CRON_SECRET',
    'SENDER_ENCRYPTION_KEY',
    'UNSUBSCRIBE_SECRET',
    'APPROVED_DELIVERY_COUNTRIES',
    'NEXT_PUBLIC_APP_URL',
  ].filter((k) => !process.env[k]?.trim())
  const campaignsOut = []
  for (const c of rows || []) {
    const schedule = evaluateSchedule(c)
    const queue = diagnostics?.by_campaign[c.id]
    const blockers = []
    if (schedule.reason !== 'eligible') blockers.push(schedule.reason)
    if (problems.length) blockers.push(...new Set(problems.map((p) => p.code)))
    if (diagnostics && !diagnostics.contacts)
      blockers.push('no_contacts_available')
    else if (diagnostics && !diagnostics.eligible)
      blockers.push('no_eligible_contacts')
    if (diagnostics && !queue?.pending && !queue?.leased && !queue?.dispatching)
      blockers.push('no_approved_messages')
    if (
      subscription &&
      (!['active', 'trialing'].includes(subscription.status) ||
        Date.parse(subscription.expires_at) <= Date.now())
    )
      blockers.push('subscription_required')
    if (
      subscription &&
      usage.count != null &&
      usage.count >=
        (plans.find((p) => p.id === subscription.plan)?.emails ?? Infinity)
    )
      blockers.push('monthly_limit')
    if (!sender.error && !mailbox) blockers.push('sender_disconnected')
    if (diagnostics && !diagnostics.workers.scheduler)
      blockers.push('scheduler_execution_unconfirmed')
    if (
      diagnostics?.workers.scheduler &&
      Date.now() - Date.parse(diagnostics.workers.scheduler) > 3600000
    )
      blockers.push('scheduler_heartbeat_overdue')
    let decision
    if (dry && !problems.length) decision = await workOne(db, user.id, c, true)
    campaignsOut.push({
      id: c.id,
      name: c.name,
      timezone: c.timezone,
      next: nextWindowTick(c),
      now: schedule.reason,
      dailyLimit: c.daily_limit,
      last: history?.campaigns?.[c.id],
      blockers,
      decision,
      queue,
    })
  }
  const activeRegions = read('Regional discovery', regions)
  return {
    problems,
    missing,
    campaigns: campaignsOut,
    jobs: counts,
    tasks: recent,
    diagnostics,
    pipeline: read('Workspace pipeline', pipeline),
    lastRun: history?.last_run,
    lastReplyCheck: history?.last_reply_check,
    lastDiscovery: history?.discovery,
    approved: diagnostics?.eligible,
    sender: mailbox?.provider,
    usage: usage.error ? null : usage.count,
    plan: subscription?.plan,
    subscriptionStatus: subscription?.status,
    expires: subscription?.expires_at,
    monthlyLimit: plans.find((p) => p.id === subscription?.plan)?.emails,
    providers: {
      overture: Boolean(activeRegions?.length ||
        (process.env.NODE_ENV !== 'production' && process.env.OVERTURE_SNAPSHOT)),
      osm: Boolean(
        process.env.OSM_GEOCODER_URL && process.env.OSM_OVERPASS_URL,
      ),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      replySync: process.env.GMAIL_REPLY_SYNC === 'true',
    },
  }
})
