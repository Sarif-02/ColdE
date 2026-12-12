import {
  actor,
  enforceRateLimit,
  checked,
  jsonBody,
  route,
  RequestError,
} from '@/lib/recovery/api'
import { searchBusinesses } from '@/lib/recovery/discovery'
import { countryCode, countries } from '@/lib/recovery/contacts.mjs'
import { submitTask } from '@/lib/recovery/tasks'
import { classifyWebsite } from '@/lib/recovery/website.mjs'
import { filterLive } from '@/lib/recovery/directory'
import { configuredValidator } from '@/lib/recovery/verification.mjs'
import { markets } from '@/lib/recovery/result.mjs'
import { createHash } from 'node:crypto'
import { requireAccess } from '@/lib/recovery/beta.mjs'
export const POST = route(async (request) => {
  const { user, db } = await actor()
  await requireAccess(db, user.id)
  const input = await jsonBody(request)
  const searchPilot = async () => {
    const businesses = await searchBusinesses({
      provider: 'overture',
      country: countryCode(input.country),
      city: input.city,
      category: input.category,
    })
    return {
      ...filterLive(businesses, input.websiteStatus || 'opportunity'),
      notice:
        'Pilot snapshot search. Saving records and contacts requires the database migrations.',
    }
  }
  const pilotOnly =
    process.env.NODE_ENV !== 'production' &&
    !!process.env.OVERTURE_SNAPSHOT &&
    !input.action &&
    input.provider === 'overture'
  try {
    await enforceRateLimit(
      db,
      user.id,
      input.action ? 'business_updates' : 'discovery',
      10,
      60,
    )
  } catch (error) {
    if (pilotOnly && error.cause?.code === 'PGRST202') return searchPilot()
    throw error
  }
  if (input.action === 'save_opportunities') {
    const { ids, release, city, category } = input
    const country = countryCode(input.country)
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 50 ||
      ids.some((id) => typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,150}$/.test(id)) ||
      typeof city !== 'string'
    )
      throw new RequestError('Select up to 50 regional places.')
    const active = checked(
      await db
        .from('colde_overture_regions')
        .select('release')
        .eq('country', country)
        .eq('city_key', city.trim().toLowerCase())
        .eq('active', true)
        .maybeSingle(),
    )
    if (!active || active.release !== release)
      throw new RequestError('The region changed. Search again.', 409)
    const places = checked(
      await db
        .from('colde_overture_places')
        .select('id,name,websites,sources')
        .eq('country', country)
        .eq('city_key', city.trim().toLowerCase())
        .eq('category', category)
        .eq('release', release)
        .in('id', ids),
    )
    if (places.length !== new Set(ids).size)
      throw new RequestError('Selected places are unavailable.', 409)
    const rows = places.map((p) => ({
      name: p.name,
      source_id: p.id,
      country,
      city,
      category,
      classification: {
        ...classifyWebsite(p.websites),
        release,
        assessed_at: new Date().toISOString(),
        attribution: 'Overture Maps',
        sources: p.sources,
      },
    }))
    return {
      saved: checked(
        await db.rpc('colde_save_opportunities', {
          p_user: user.id,
          p_campaign: input.campaignId || null,
          p_rows: rows,
        }),
      ),
    }
  }
  if (input.action === 'link_campaign') {
    if (!input.id || !input.campaignId)
      throw new RequestError('Choose a business and a campaign.')
    const membership = {
      user_id: user.id,
      campaign_id: input.campaignId,
      business_id: input.id,
    }
    // Both composite foreign keys require this workspace to own each record.
    const result = await db
      .from('colde_campaign_businesses')
      .upsert(membership, { ignoreDuplicates: true })
    if (result.error?.code === '23503')
      throw new RequestError('Business or campaign unavailable.', 404)
    checked(result)
    return { linked: true }
  }
  if (input.action === 'review_website') {
    const { id, status, evidence, website } = input
    if (
      ![
        'no_website_found',
        'website_unavailable',
        'independent_website',
        'unconfirmed',
      ].includes(status) ||
      typeof evidence !== 'string' ||
      evidence.trim().length < 12 ||
      evidence.length > 500
    )
      throw new RequestError(
        'Record the business identity, location and evidence for your assessment.',
      )
    if (
      status === 'independent_website' &&
      classifyWebsite([website]).status !== 'independent_website'
    )
      throw new RequestError('Supply the official website URL.')
    const review = {
      status,
      source: evidence.trim(),
      website: status === 'independent_website' ? new URL(website).href : null,
      assessed_at: new Date().toISOString(),
      confidence: 'reviewed',
      review_status: 'reviewed',
    }
    const row = checked(
      await db
        .from('colde_businesses')
        .update({ website_review: review })
        .eq('id', id)
        .eq('user_id', user.id)
        .select('id')
        .maybeSingle(),
    )
    if (!row) throw new RequestError('Business unavailable.', 404)
    return { updated: true }
  }
  if (input.action === 'import') return submitTask(db, user.id, 'business_import', input)
  if (input.action === 'bookmark' || input.action === 'manual') {
    const b = input.record || {},
      country = countryCode(b.country)
    if (
      !country ||
      ![b.name, b.city, b.category].every(
        (v) => typeof v === 'string' && v.trim() && v.length < 200,
      )
    )
      throw new RequestError('Business name, city, country and category are required.')
    const manual = input.action === 'manual'
    if (!manual && !['OpenStreetMap', 'Overture Maps'].includes(b.provider))
      throw new RequestError('Unsupported source.')
    const source_id = manual
      ? createHash('sha256').update([b.name, country, b.city].join('\n')).digest('hex')
      : b.source_id
    if (
      manual &&
      b.reviewStatus &&
      !['no_website_found', 'website_unavailable'].includes(b.reviewStatus)
    )
      throw new RequestError('Choose a supported assessment.')
    if (manual && b.reviewStatus && String(b.reviewEvidence || '').trim().length < 12)
      throw new RequestError(
        'Record the business identity, location and assessment evidence.',
      )
    const review =
      manual && b.reviewStatus
        ? {
            status: b.reviewStatus,
            source: String(b.reviewEvidence).slice(0, 500),
            assessed_at: new Date().toISOString(),
          }
        : null
    const classification = classifyWebsite(
      manual ? [b.website] : (b.classification?.evidence || []).map((e) => e.url),
      review,
    )
    classification.assessed_at ||= new Date().toISOString()
    classification.attribution = manual
      ? 'User provided'
      : String(b.attribution || b.provider).slice(0, 500)
    classification.source_date = manual ? null : b.observed_at
    if (!manual && b.provider === 'Overture Maps' && typeof b.release === 'string')
      classification.release = b.release.slice(0, 30)
    checked(
      await db.from('colde_businesses').upsert(
        {
          user_id: user.id,
          provider: manual ? 'Manual' : b.provider,
          source_id,
          name: b.name,
          category: b.category,
          country,
          city: b.city,
          classification,
          ...(review && {
            website_review: {
              ...review,
              review_status: 'reviewed',
              confidence: 'reviewed',
            },
          }),
        },
        { onConflict: 'user_id,provider,source_id' },
      ),
    )
    return { success: true }
  }
  try {
    return await submitTask(db, user.id, 'discovery', input)
  } catch (error) {
    if (
      pilotOnly &&
      error.cause?.code === 'PGRST205' &&
      error.cause.message?.includes("'public.colde_tasks'")
    )
      return searchPilot()
    throw error
  }
})
export const GET = route(async (request) => {
  const { user, db } = await actor()
  const params = new URL(request.url).searchParams
  if (params.has('campaigns')) {
    const campaigns = checked(
      await db
        .from('campaigns')
        .select('id,name,niche,country,city,status')
        .eq('user_id', user.id),
    )
    const plans=checked(await db.from('colde_discovery_plans').select('*').eq('user_id',user.id))
    const account = checked(
      await db.from('profiles').select('daily_limit').eq('id', user.id).maybeSingle(),
    )
    const counts = checked(
      await db.rpc('colde_opportunity_counts', {
        p_user: user.id,
        p_markets: markets(),
        p_countries: {
          uae: 'AE',
          ...Object.fromEntries(
            Object.entries(countries).flatMap(([code, name]) => [
              [code.toLowerCase(), code],
              [name.toLowerCase(), code],
            ]),
          ),
        },
      }),
    )
    return {
      campaigns: campaigns.map((c) => ({
        ...c,
        discovery:plans.find(plan=>plan.campaign_id===c.id),
        country: countryCode(c.country),
        allowed: markets().includes(countryCode(c.country)),
        counts: counts.find((row) => row.campaign_id === c.id),
      })),
      dailyLimit: account?.daily_limit,
    }
  }
  if (params.has('regions')) {
    await enforceRateLimit(db,user.id,'coverage',30,60)
    const regions=checked(await db.rpc('colde_region_coverage'))
    const requests=checked(await db.from('colde_region_requests').select('country,city_key,requested_at').eq('user_id',user.id))
    const validation=await db.from('colde_contacts').select('id',{count:'exact',head:true})
      .eq('user_id',user.id).eq('verification->>status','provider_valid')
      .gte('verification->>checked_at',new Date(Date.now()-30*86400000).toISOString())
    checked(validation)
    const validator = configuredValidator(user.id)
    let verificationAttempts = 0
    if (validator) {
      const attempts = await db.from('colde_audit').select('id', { count: 'exact', head: true })
        .eq('user_id', user.id).eq('action', 'validation_attempt_' + validator.id)
        .gte('happened_at', new Date(Date.now() - 86400000).toISOString())
      checked(attempts)
      verificationAttempts = attempts.count
    }
    return {regions,requests,allowed:markets(),validated:validation.count,
      liveConfigured:Boolean(process.env.OSM_GEOCODER_URL && process.env.OSM_OVERPASS_URL),
      verificationConfigured:Boolean(validator), verificationProvider:validator?.name, verificationAttempts}
  }
  const page = Number(params.get('page') || 0)
  if (!Number.isSafeInteger(page) || page < 0 || page > 100000)
    throw new RequestError('Invalid business page.')
  const businesses = checked(
    await db
      .from('colde_businesses')
      .select('*,colde_contacts(count),colde_campaign_businesses(campaign_id)')
      .eq('user_id', user.id)
      .order('observed_at', { ascending: false })
      .order('id')
      .range(page * 50, page * 50 + 50),
  )
  return {
    businesses: businesses.slice(0, 50),
    hasMore: businesses.length > 50,
  }
})
