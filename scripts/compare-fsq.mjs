import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { classifyWebsite } from '../lib/recovery/website.mjs'

const normalize = name => name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const radians = Math.PI / 180
const allowed = ['country', 'fsq_place_id', 'name', 'latitude', 'longitude', 'date_refreshed', 'role_candidate']

// OS Places input is prefiltered at the source. Never export a contact or a matched ID.
export function compare(region, baseline, rows) {
  const restaurants = region.places.filter(p => p.category === 'Restaurant')
  const opportunity = restaurants.filter(p => classifyWebsite(p.websites).status !== 'independent_website')
  const current = new Set(baseline?.map(c => c.id))
  const summary = {
    city: region.city, release: region.release,
    restaurants: restaurants.length, opportunity: opportunity.length,
    qualified: baseline ? opportunity.filter(p => current.has(p.id)).length : null, fsq: null,
  }
  if (!rows) return summary
  const [west,south,east,north] = region.bbox
  const byName = new Map()
  const ids = new Set()
  for (const row of rows) {
    if (Object.keys(row).some(key => !allowed.includes(key)) ||
      !row.fsq_place_id || typeof row.role_candidate !== 'boolean' ||
      !Number.isFinite(row.latitude) || !Number.isFinite(row.longitude) ||
      typeof row.name !== 'string' || ids.has(row.fsq_place_id))
      throw Error('Use the deduplicated, redacted OS Places query in docs/PROVIDERS.md')
    ids.add(row.fsq_place_id)
    if (row.country !== region.country || row.latitude < south || row.latitude > north ||
      row.longitude < west || row.longitude > east) continue
    const key = normalize(row.name)
    if (!key) continue
    if (!byName.has(key)) byName.set(key, [])
    byName.get(key).push(row)
  }
  const links = new Map()
  const frequency = new Map()
  // Count reverse matches against all restaurants, including those with websites.
  for (const p of restaurants) {
    const near = (byName.get(normalize(p.name)) || []).filter(row =>
      Math.hypot(row.latitude - p.lat, (row.longitude - p.lon) * Math.cos(p.lat * radians)) * 111320 <= 35)
    links.set(p.id, near)
    for (const row of near) frequency.set(row, (frequency.get(row) || 0) + 1)
  }
  let matched = 0, ambiguous = 0, candidates = 0, overlap = 0, stale = 0
  const asOf = Date.parse(region.release.slice(0, 10))
  for (const p of opportunity) {
    const matches = links.get(p.id)
    if (!matches.length) continue
    if (matches.length !== 1 || frequency.get(matches[0]) !== 1) { ambiguous++; continue }
    matched++
    const row = matches[0]
    const age = asOf - Date.parse(row.date_refreshed)
    if (!(age >= 0 && age <= 365 * 86400000)) { stale++; continue }
    if (!row.role_candidate) continue
    candidates++
    if (current.has(p.id)) overlap++
  }
  summary.fsq = { matched, ambiguous, stale, candidates, overlap: baseline ? overlap : null,
    additional: baseline ? candidates - overlap : null }
  return summary
}

function readPrivate(path) {
  if (statSync(path).size > 32 * 1024 * 1024) throw Error('Split into smaller regions.')
  return readFileSync(path, 'utf8')
}

if (import.meta.main) {
  const dir = '.local-data/regions-assessed'
  const out = []
  for (const file of readdirSync(dir).sort()) {
    if (!/^[A-Z]{2}-[a-z-]+-\d{4}-\d\d-\d\d\.\d+\.json$/.test(file)) continue
    const region = JSON.parse(readPrivate(dir + '/' + file))
    const slug = file.replace(/-\d{4}-.*$/, '')
    // Parse only the reviewed extractor's JSON payload. Never execute SQL.
    const source = '.local-data/' + slug + '-expanded.sql'
    let baseline = null
    if (existsSync(source)) {
      const data = readPrivate(source).match(/jsonb_to_recordset\('(.*)'::jsonb\)/)
      if (!data) throw Error('Unexpected candidate format')
      baseline = JSON.parse(data[1].replaceAll("''", "'")).map(c => {
        if (c.release !== region.release || c.country !== region.country ||
            c.city_key !== region.city.toLowerCase() || c.category !== 'Restaurant' ||
            !region.places.some(p => p.id === c.id && p.name === c.name &&
              p.sources.some(s => s.dataset === c.dataset && s.record_id === c.source_record && s.license === c.license)))
          throw Error('Candidate provenance mismatch')
        return { id: c.id }
      })
    }
    const path = '.local-data/fsq-' + file
    const rows = existsSync(path) ? JSON.parse(readPrivate(path)) : null
    out.push(compare(region, baseline, rows))
  }
  console.log(JSON.stringify(out, null, 2))
}
