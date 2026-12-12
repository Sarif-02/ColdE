import { actor, checked, jsonBody, RequestError, route } from '@/lib/recovery/api'
import { countryCode } from '@/lib/recovery/contacts.mjs'
import { categories, languages } from '@/lib/recovery/markets.mjs'
import { websiteFilters } from '@/lib/recovery/website.mjs'
import { executeTask } from '@/lib/recovery/tasks'
import { requireAccess } from '@/lib/recovery/beta.mjs'

export const POST = route(async (request) => {
  const { db, user } = await actor('campaign_discovery', 10)
  await requireAccess(db, user.id)
  const input = await jsonBody(request, 8000)
  if (input.action === 'continue') {
    if (typeof input.campaignId !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.campaignId))
      throw new RequestError('Choose an existing campaign.')
    const plan = checked(
      await db
        .from('colde_discovery_plans')
        .select('task_id')
        .eq('user_id', user.id)
        .eq('campaign_id', input.campaignId)
        .maybeSingle(),
    )
    if (!plan) throw new RequestError('No discovery plan for this campaign.', 404)
    if (plan.task_id) await executeTask(db, plan.task_id)
    return { refreshed: true }
  }
  const country = countryCode(input.country)
  const city = String(input.city || '')
    .trim()
    .replace(/\s+/g, ' ')
  if (!country || !/^[\p{L}\p{M}\d][\p{L}\p{M}\d .,'’()-]{0,79}$/u.test(city))
    throw new RequestError('Choose a supported country and a city or named region.')
  if (input.action === 'prepare') {
    const key = city.toLowerCase()
    const installed = checked(
      await db
        .from('colde_overture_regions')
        .select('release')
        .eq('country', country)
        .eq('city_key', key)
        .eq('active', true)
        .maybeSingle(),
    )
    if (installed) return { state: 'installed' }
    checked(
      await db
        .from('colde_region_requests')
        .upsert({ user_id: user.id, country, city_key: key }, { ignoreDuplicates: true }),
    )
    return { state: 'pending' }
  }
  if (typeof input.campaignId !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.campaignId))
    throw new RequestError('Choose an existing campaign.')
  const campaign = checked(
    await db
      .from('campaigns')
      .select('id,status')
      .eq('user_id', user.id)
      .eq('id', input.campaignId)
      .maybeSingle(),
  )
  if (!campaign) throw new RequestError('Campaign unavailable.', 404)
  const { frequency, websiteStatus, category, language, portfolioIds } = input
  const sender = countryCode(input.senderCountry)
  if (
    !['once', 'weekly', 'monthly', 'off'].includes(frequency) ||
    !Object.hasOwn(websiteFilters, websiteStatus) ||
    !categories.includes(category) ||
    !languages.includes(language) ||
    (input.senderCountry && !sender)
  )
    throw new RequestError('Check discovery frequency, website filter, category and language.')
  if (portfolioIds != null) {
    if (
      !Array.isArray(portfolioIds) ||
      portfolioIds.length > 50 ||
      portfolioIds.some((id) => typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id))
    )
      throw new RequestError('Invalid portfolio selection.')
    if (portfolioIds.length) {
      const links = checked(
        await db
          .from('portfolio_links')
          .select('id')
          .eq('user_id', user.id)
          .in('id', portfolioIds),
      )
      if (links.length !== portfolioIds.length)
        throw new RequestError('Portfolio selection unavailable.')
    }
  }
  const state = frequency === 'off' || campaign.status !== 'active' ? 'paused' : 'pending'
  checked(
    await db.from('colde_discovery_plans').upsert({
      user_id: user.id,
      campaign_id: campaign.id,
      country,
      city,
      category,
      language,
      website_filter: websiteStatus,
      frequency,
      sender_country: sender || null,
      portfolio_ids: portfolioIds ?? null,
      task_id: null,
      matched: null,
      last_error: null,
      state,
      next_run: frequency === 'off' ? null : new Date().toISOString(),
    }),
  )
  const task = checked(await db.rpc('colde_queue_discovery', { p_campaign: campaign.id }))
  if (task) await executeTask(db, task)
  return checked(
    await db
      .from('colde_discovery_plans')
      .select('state,matched,last_error')
      .eq('user_id', user.id)
      .eq('campaign_id', campaign.id)
      .single(),
  )
})
