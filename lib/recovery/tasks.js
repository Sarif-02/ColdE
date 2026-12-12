import { analyzePortfolio } from './portfolio-analysis.mjs'
import { checked, RequestError } from './result.mjs'
import { searchDirectory } from './directory.js'
import { generateDraft } from './draft'
import { importContacts, importBusinesses } from './imports'
import { countryCode } from './contacts.mjs'
import { requireAccess, reserveBeta, taskMeter } from './beta.mjs'

export async function executeTask(db, id = null) {
  const task = checked(await db.rpc('colde_claim_task', { p_id: id }))
  if (!task) return null
  let result = null,
    failure = null
  try {
    const profile = checked(
      await db
        .from('profiles')
        .select('role')
        .eq('id', task.user_id)
        .maybeSingle(),
    )
    if (!profile || profile.role === 'suspended')
      throw new RequestError('Account unavailable.', 403)
    const input = task.payload
    // Recheck after claim. The user could have lost access since queueing.
    if (await requireAccess(db, task.user_id) === 'beta')
      await reserveBeta(db, task.user_id, taskMeter(task.kind, input))
    switch (task.kind) {
      case 'portfolio_scan': {
        const link = checked(
          await db
            .from('portfolio_links')
            .select('url,description,highlight')
            .eq('user_id', task.user_id)
            .eq('id', input.linkId)
            .eq('scan_task_id', task.id)
            .maybeSingle(),
        )
        if (!link)
          throw new RequestError('This link was removed or replaced.', 404)
        result = await analyzePortfolio(link)
        break
      }
      case 'discovery': {
        if (task.campaign_id) {
          result = checked(await db.rpc('colde_run_discovery',{p_id:task.id,p_lease:task.lease}))
          break
        }
        result = await searchDirectory(db,
          {
            provider: input.provider || 'osm',
            country: countryCode(input.country),
            city: input.city,
            category: input.category || input.niche,
            radius: input.radius, cursor: input.cursor, userId: task.user_id, websiteStatus: input.websiteStatus,
          },
          async () =>
            checked(
              await db.rpc('colde_rate', {
                p_bucket: 'osm:public-geocoder',
                p_max: 1,
                p_seconds: 2,
              }),
            ),
        )
        break
      }
      case 'draft':
        result = await generateDraft(input)
        break
      case 'contact_import':
        result = await importContacts(db, task.user_id, input)
        break
      case 'business_import':
        result = await importBusinesses(db, task.user_id, input)
        break
      default:
        throw new RequestError('Unsupported task.')
    }
  } catch (error) {
    failure =
      error instanceof RequestError
        ? error
        : new RequestError('Provider or storage unavailable.', 503)
  }
  if (failure) {
    console.warn('ColdE task failed', {
      taskId: task.id,
      kind: task.kind,
      code: failure.code,
      databaseCode: failure.cause?.code,
    })
    if (task.kind === 'portfolio_scan')
      result = {
        scanStatus: ['website_inaccessible', 'requires_configuration'].includes(
          failure.code,
        )
          ? failure.code
          : 'failed',
      }
  }
  const updated = checked(
    await db.rpc('colde_end_task', {
      p_id: task.id,
      p_lease: task.lease,
      p_result: result,
      p_error: failure?.message || null,
      p_retry: Boolean(
        failure &&
        failure.status >= 500 &&
        failure.code !== 'requires_configuration' &&
        failure.code !== 'DATABASE_MIGRATION_REQUIRED' &&
        !/configure|configuration|load an attributed/i.test(failure.message),
      ),
    }),
  )
  if (!updated)
    throw new RequestError('Task lease expired during execution.', 409)
  return { id: task.id, result, failure }
}
export async function submitTask(db, user, kind, payload) {
  const row = checked(
    await db
      .from('colde_tasks')
      .insert({ user_id: user, kind, payload, ...(kind === 'draft' && payload.campaignId ? { campaign_id: payload.campaignId } : {}) })
      .select('id')
      .single(),
  )
  const execution = await executeTask(db, row.id)
  if (!execution)
    throw new RequestError(
      'Task is already being processed. Check Campaign health.',
      409,
    )
  if (execution.failure) throw execution.failure
  return { ...execution.result, taskId: row.id }
}
