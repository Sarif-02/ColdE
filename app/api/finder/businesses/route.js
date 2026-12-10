import {
  actor,
  enforceRateLimit,
  checked,
  jsonBody,
  route,
  RequestError,
} from '@/lib/recovery/api'
import { searchBusinesses } from '@/lib/recovery/discovery'
import { countryCode } from '@/lib/recovery/contacts.mjs'
import { submitTask } from '@/lib/recovery/tasks'
import { classifyWebsite } from '@/lib/recovery/website.mjs'
import { createHash } from 'node:crypto'
export const POST = route(async (request) => {
  const { user, db } = await actor()
  const input = await jsonBody(request)
  const searchPilot = async () => {
    const businesses = await searchBusinesses({
      provider: 'overture',
      country: countryCode(input.country),
      city: input.city,
      category: input.category,
    })
    return {
      businesses,
      total: businesses.length,
      notice:
        'Pilot snapshot search. Saving records and contacts requires the database migrations.',
    }
  }
  const pilotOnly = process.env.NODE_ENV !== 'production' && !!process.env.OVERTURE_SNAPSHOT && !input.action && input.provider === 'overture'
  try {
    await enforceRateLimit(db, user.id, 'discovery', 10, 60)
  } catch (error) {
    if (pilotOnly && error.cause?.code === 'PGRST202') return searchPilot()
    throw error
  }
  if (input.action === 'import')
    return submitTask(db, user.id, 'business_import', input)
  if (input.action === 'bookmark' || input.action === 'manual') {
    const b = input.record || {},
      country = countryCode(b.country)
    if (
      !country ||
      ![b.name, b.city, b.category].every(
        (v) => typeof v === 'string' && v.trim() && v.length < 200,
      )
    )
      throw new RequestError(
        'Business name, city, country and category are required.',
      )
    const manual = input.action === 'manual'
    if (!manual && !['OpenStreetMap', 'Overture Maps'].includes(b.provider))
      throw new RequestError('Unsupported source.')
    const source_id = manual
      ? createHash('sha256')
          .update([b.name, country, b.city].join('\n'))
          .digest('hex')
      : b.source_id
    const review =
      manual && b.reviewEvidence
        ? {
            status: b.reviewStatus,
            source: String(b.reviewEvidence).slice(0, 500),
          }
        : null
    const classification = classifyWebsite(
      manual
        ? [b.website]
        : (b.classification?.evidence || []).map((e) => e.url),
      review,
    )
    classification.attribution = manual
      ? 'User provided'
      : String(b.attribution || b.provider).slice(0, 500)
    classification.source_date = manual ? null : b.observed_at
    if (!manual && b.provider === 'Overture Maps' && typeof b.release === 'string')
      classification.release = b.release.slice(0,30)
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
  if (params.has('regions')) {
    const regions = checked(await db.from('colde_overture_regions').select('country,city_key,release,row_count')
      .eq('active', true).order('country').order('city_key'))
    return { regions }
  }
  const page = Number(params.get('page') || 0)
  if (!Number.isSafeInteger(page) || page < 0 || page > 100000)
    throw new RequestError('Invalid business page.')
  const businesses = checked(
    await db
      .from('colde_businesses')
      .select('*,colde_contacts(count)')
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
