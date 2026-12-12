import { readFile, stat } from 'node:fs/promises'
import { RequestError } from './result.mjs'
import { classifyWebsite } from './website.mjs'

export const categories = {
  Bakery: ['shop', 'bakery'],
  Restaurant: ['amenity', 'restaurant'],
  Cafe: ['amenity', 'cafe'],
  Dentist: ['amenity', 'dentist'],
  Gym: ['leisure', 'fitness_centre'],
  Salon: ['shop', 'hairdresser'],
  Florist: ['shop', 'florist'],
}
const cityCache = new Map()

async function providerRequest(url, options, name) {
  let response
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'User-Agent': 'ColdE/1.0 (+https://github.com/Sarif-02/ColdE)',
      },
    })
  } catch {
    throw new RequestError(
      name + ' unavailable or timed out. Retry later.',
      502,
      { code: 'PROVIDER_UNAVAILABLE' },
    )
  }
  if (!response.ok) {
    const message =
      response.status === 429
        ? ' rate limit reached. Retry later.'
        : response.status === 403
          ? ' denied this request. Check the configured endpoint and its usage policy.'
          : response.status === 502 || response.status === 504
            ? ' gateway unavailable or at capacity. Retry later.'
            : ' unavailable. Retry later.'
    throw new RequestError(
      name + message + ' (HTTP ' + response.status + ')',
      response.status === 429 ? 429 : 502,
      { code: response.status >= 500 ? 'PROVIDER_UNAVAILABLE' : 'PROVIDER_DENIED' },
    )
  }
  try {
    return await response.json()
  } catch {
    throw new RequestError(name + ' returned an unreadable response.', 502)
  }
}
export function validateSelection({ country, city, category }) {
  if (
    !country ||
    typeof city !== 'string' ||
    !city.trim() ||
    city.length > 100 ||
    !Object.hasOwn(categories, category)
  )
    throw new RequestError('Select a supported category, country and city.')
}
export async function searchBusinesses(selection, reservePublicGeocoder) {
  const { provider, country, city, category } = selection
  validateSelection(selection)
  if (provider === 'google')
    throw new RequestError(
      'Google Places storage is disabled for this directory.',
      422,
    )
  if (provider === 'overture') {
    if (process.env.NODE_ENV === 'production' || !process.env.OVERTURE_SNAPSHOT)
      throw new RequestError(
        'Load an attributed Overture city snapshot in server configuration.',
        503,
      )
    let rows
    try {
      if ((await stat(process.env.OVERTURE_SNAPSHOT)).size > 2097152) throw Error()
      rows = JSON.parse(await readFile(process.env.OVERTURE_SNAPSHOT, 'utf8'))
      if (!Array.isArray(rows)) throw Error()
    } catch {
      throw new RequestError(
        'Configure OVERTURE_SNAPSHOT with a readable city snapshot.',
        503,
      )
    }
    return rows
      .filter(
        (r) =>
          r.country === country &&
          r.city.toLowerCase() === city.trim().toLowerCase() &&
          r.category === category,
      )
      .slice(0, 50)
      .map((r) => ({
        provider: 'Overture Maps',
        source_id: r.id,
        name: r.name,
        category,
        country,
        city,
        observed_at: r.release,
        attribution: r.attribution,
        classification: classifyWebsite(r.websites || []),
      }))
  }
  if (provider !== 'osm') throw new RequestError('Unknown discovery provider.')
  if (!process.env.OSM_GEOCODER_URL || !process.env.OSM_OVERPASS_URL)
    throw new RequestError(
      'Live OpenStreetMap search is unavailable. Configure an approved geocoder and Overpass service for live searches.',
      503,
      { code: 'PROVIDER_UNAVAILABLE' },
    )
  const geo = new URL(
    'search',
    process.env.OSM_GEOCODER_URL.replace(/\/?$/, '/'),
  )
  geo.search = new URLSearchParams({
    city: city.trim(),
    countrycodes: country.toLowerCase(),
    format: 'jsonv2',
    limit: '1',
  })
  let hit = cityCache.get(geo.href)
  if (!hit || hit.expires <= Date.now()) {
    if (
      geo.hostname === 'nominatim.openstreetmap.org' &&
      reservePublicGeocoder &&
      !(await reservePublicGeocoder())
    )
      throw new RequestError(
        'The public geocoder is busy. Retry in a few seconds.',
        429,
      )
    const places = await providerRequest(
      geo,
      { signal: AbortSignal.timeout(8000) },
      'Geocoding service',
    )
    if (!Array.isArray(places))
      throw new RequestError('Geocoding service returned invalid results.', 502)
    hit = { place: places[0], expires: Date.now() + 86400000 }
    if (cityCache.size >= 250) cityCache.delete(cityCache.keys().next().value)
    cityCache.set(geo.href, hit)
  }
  const { place } = hit
  if (!place)
    throw new RequestError(
      'This city could not be located in the selected country.',
      422,
    )
  const lat = Number(place.lat),
    lon = Number(place.lon)
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  )
    throw new RequestError('Invalid provider coordinates.', 502)
  const bounds = place.boundingbox?.map(Number)
  const box =
    bounds?.length === 4 &&
    bounds.every(Number.isFinite) &&
    bounds[0] >= -90 &&
    bounds[1] <= 90 &&
    bounds[2] >= -180 &&
    bounds[3] <= 180 &&
    bounds[0] < bounds[1] &&
    bounds[2] < bounds[3]
      ? '(' + [bounds[0], bounds[2], bounds[1], bounds[3]].join(',') + ')'
      : ''
  const radius = Number(selection.radius || 2500)
  if (![500,1000,2500,5000].includes(radius)) throw new RequestError('Choose a supported search radius.')
  const [k, v] = categories[category]
  const query =
    '[out:json][timeout:8];nwr["' +
    k +
    '"="' +
    v +
    '"]["name"](around:' + radius + ',' +
    lat +
    ',' +
    lon +
    ')' +
    box +
    ';out tags 50;'
  const data = await providerRequest(
    process.env.OSM_OVERPASS_URL,
    {
      method: 'POST',
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(10000),
    },
    'Overpass service',
  )
  if (data.remark || !Array.isArray(data.elements))
    throw new RequestError('Provider returned an incomplete search.', 502)
  const unique = new Map(
    data.elements
      .filter((e) => e.id && e.type && e.tags?.name)
      .map((e) => [e.type + '/' + e.id, e]),
  )
  return [...unique.values()].map((e) => ({
    provider: 'OpenStreetMap',
    source_id: e.type + '/' + e.id,
    name: e.tags.name,
    category,
    country,
    city,
    observed_at: data.osm3s?.timestamp_osm_base || null,
    attribution: '© OpenStreetMap contributors · ODbL',
    classification: classifyWebsite([
      e.tags.website,
      e.tags['contact:website'],
      e.tags.url,
      e.tags['contact:facebook'],
      e.tags['contact:instagram'],
    ]),
  }))
}
