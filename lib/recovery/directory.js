import { checked, RequestError } from './result.mjs'
import { classifyWebsite } from './website.mjs'
import { searchBusinesses, validateSelection } from './discovery.js'

async function regionalPage(db, { country, city, category, cursor }) {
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
  region = cursor
    ? region.eq('release', cursor.release)
    : region.eq('active', true)
  const imported = checked(await region.maybeSingle())
  if (!imported) return null
  let query = db
    .from('colde_overture_places')
    .select('id,name,websites,sources')
    .eq('country', country)
    .eq('city_key', cityKey)
    .eq('release', imported.release)
    .eq('category', category)
  if (cursor) query = query.gt('id', cursor.id)
  const rows = checked(await query.order('id').limit(51))
  const businesses = rows.slice(0, 50).map((row) => ({
    provider: 'Overture Maps',
    source_id: row.id,
    name: row.name,
    country,
    city,
    category,
    release: imported.release,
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
          row.sources.map((s) =>
            [s.dataset, s.license].filter(Boolean).join(' '),
          ),
        ),
      ].join(', '),
    classification: classifyWebsite(row.websites),
  }))
  return {
    businesses,
    total: businesses.length,
    nextCursor:
      rows.length > 50 ? { id: rows[49].id, release: imported.release } : null,
    notice:
      'Regional extract · ' +
      imported.release +
      '. Results cover the imported area of ' +
      city.trim() +
      '.',
  }
}

export async function searchDirectory(db, selection, reservePublicGeocoder) {
  validateSelection(selection)
  const { provider, cursor } = selection
  if (provider === 'overture') {
    const page = await regionalPage(db, selection)
    if (page) return page
    if (cursor)
      throw new RequestError(
        'This release is unavailable. Start a new search.',
        409,
      )
    if (
      process.env.NODE_ENV !== 'production' &&
      process.env.OVERTURE_SNAPSHOT
    ) {
      const businesses = await searchBusinesses(selection)
      if (businesses.length)
        return {
          businesses,
          total: businesses.length,
          notice: 'Local pilot extract.',
        }
    }
    throw new RequestError(
      'No regional Overture extract is installed for this city.',
      422,
    )
  }
  try {
    const businesses = await searchBusinesses(selection, reservePublicGeocoder)
    return { businesses, total: businesses.length }
  } catch (error) {
    if (provider !== 'osm' || error.code !== 'PROVIDER_UNAVAILABLE') throw error
    let fallback
    try {
      fallback = await regionalPage(db, selection)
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
