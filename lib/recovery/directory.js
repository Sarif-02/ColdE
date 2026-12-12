import { checked, RequestError } from './result.mjs'
import { classifyWebsite, websiteFilters, matchesStatus } from './website.mjs'
import { searchBusinesses, validateSelection } from './discovery.js'

async function regionalPage(
  db,
  { userId, country, city, category, cursor, websiteStatus = 'opportunity' },
) {
  const cityKey = city.trim().toLowerCase()
  if (
    cursor &&
    (typeof cursor.id !== 'string' ||
      !cursor.id.length ||
      cursor.id.length > 150 ||
      !/^\d{4}-\d{2}-\d{2}\.\d+$/.test(cursor.release))
  )
    throw new RequestError('Invalid directory page.')
  let region = db
    .from('colde_overture_regions')
    .select('release')
    .eq('country', country)
    .eq('city_key', cityKey)
  region = cursor ? region.eq('release', cursor.release) : region.eq('active', true)
  const imported = checked(await region.maybeSingle())
  if (!imported) return null
  const { rows, counts, total } = checked(
    await db.rpc('colde_opportunity_page', {
      p_user: userId,
      p_country: country,
      p_city: cityKey,
      p_release: imported.release,
      p_category: category,
      p_filter: websiteStatus,
      p_after: cursor?.id || '',
    }),
  )
  const businesses = rows.slice(0, 50).map((row) => {
    const classification = classifyWebsite(row.websites, row.website_review)
    return {
      provider: 'Overture Maps',
      source_id: row.id,
      name: row.name,
      country,
      city,
      category,
      release: imported.release,
      classification: { ...classification, status: row.status },
      candidates: Number(row.candidates),
      observed_at:
        row.sources
          .map((s) => s.update_time)
          .filter(Boolean)
          .sort()
          .at(-1) || null,
      attribution:
        'Overture Maps · ' +
        [
          ...new Set(
            row.sources.map((s) => [s.dataset, s.license].filter(Boolean).join(' ')),
          ),
        ].join(', '),
    }
  })
  return {
    businesses,
    total,
    counts,
    nextCursor:
      rows.length > 50
        ? {
            id: businesses.at(-1).source_id,
            release: imported.release,
            websiteStatus,
            country,
            cityKey,
            category,
          }
        : null,
    notice:
      'Regional extract · ' +
      imported.release +
      '. Results cover the imported area of ' +
      city.trim() +
      '.',
  }
}

export function filterLive(rows, filter) {
  const counts = {}
  for (const row of rows)
    counts[row.classification.status] = (counts[row.classification.status] || 0) + 1
  const businesses = rows.filter((row) => matchesStatus(row.classification.status, filter))
  return { businesses, total: businesses.length, counts }
}

export async function searchDirectory(db, selection, reservePublicGeocoder) {
  validateSelection(selection)
  const filter = selection.websiteStatus ?? 'opportunity'
  if (typeof filter !== 'string' || !Object.hasOwn(websiteFilters, filter))
    throw new RequestError('Choose a supported website status.')
  const token = selection.cursor
  if (
    token &&
    (token.websiteStatus !== filter ||
      token.country !== selection.country ||
      token.category !== selection.category ||
      token.cityKey !== selection.city.trim().toLowerCase())
  )
    throw new RequestError('Start a new search when changing the filters.')
  const { provider, cursor } = selection
  if (provider === 'overture') {
    const page = await regionalPage(db, { ...selection, websiteStatus: filter })
    if (page) return page
    if (cursor)
      throw new RequestError('This release is unavailable. Start a new search.', 409)
    if (process.env.NODE_ENV !== 'production' && process.env.OVERTURE_SNAPSHOT) {
      const businesses = await searchBusinesses(selection)
      if (businesses.length)
        return {
          ...filterLive(businesses, filter),
          notice: 'Local pilot extract.',
        }
    }
    throw new RequestError('No regional Overture extract is installed for this city.', 422)
  }
  try {
    const businesses = await searchBusinesses(selection, reservePublicGeocoder)
    return filterLive(businesses, filter)
  } catch (error) {
    if (provider !== 'osm' || error.code !== 'PROVIDER_UNAVAILABLE') throw error
    let fallback
    try {
      fallback = await regionalPage(db, { ...selection, websiteStatus: filter })
    } catch {
      throw error
    }
    if (!fallback) throw error
    return {
      ...fallback,
      notice: error.message + ' Showing Overture Maps. ' + fallback.notice,
    }
  }
}
