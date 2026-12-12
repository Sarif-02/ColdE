// Run on an operator host. Queue entries never supply coordinates, commands, paths or origins.
import { readFile, mkdtemp, readdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { countries } from '../lib/recovery/markets.mjs'

const run = promisify(execFile)
const script = (name) => fileURLToPath(new URL(name, import.meta.url))

export function planRegions(catalog, requests, installed) {
  if (!Array.isArray(catalog) || catalog.length > 200) throw Error('Invalid market catalog')
  return catalog.filter(({ country, city, bbox, release, refresh }) => {
    if (
      !Object.hasOwn(countries, country) ||
      typeof city !== 'string' ||
      !/^[\p{L}\d][\p{L}\p{M}\d .,'’()-]{0,79}$/u.test(city) ||
      city.includes('..') ||
      !/^\d{4}-\d\d-\d\d[.]\d+$/.test(release) ||
      !Array.isArray(bbox) ||
      bbox.length !== 4 ||
      !bbox.every(Number.isFinite)
    )
      throw Error('Review approved region inputs')
    const [w, s, e, n] = bbox
    if (
      w < -180 ||
      e > 180 ||
      s < -90 ||
      n > 90 ||
      e <= w ||
      n <= s ||
      e - w > 0.25 ||
      n - s > 0.25
    )
      throw Error('Invalid boundaries')
    const matches = (r) => r.country === country && r.city_key === city.toLowerCase()
    const current = installed.find(matches)
    if (!current) return requests.some(matches)
    if (current.release === release) return current.field_counts == null && refresh === true
    return (
      refresh === true && release.localeCompare(current.release, 'en', { numeric: true }) > 0
    )
  })
}

export async function extractRegion({ country, city, release, bbox }, root) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) =>
      /^(path|systemroot|temp|tmp|home|userprofile|pythonpath|localappdata)$/i.test(name),
    ),
  )
  const dir = await mkdtemp(join(root, 'worker-'))
  await run(
    'python',
    [script('overture_region.py'), '--market', country + '/' + city,
      '--release', release, '--bbox', ...bbox.map(String), '--output-dir', dir],
    { env, timeout: 600000 },
  )
  const files = await readdir(dir)
  if (files.length !== 1 || !files[0].endsWith('.json')) throw Error('Missing output')
  return join(dir, files[0])
}

async function worker() {
  const { createClient } = await import('@supabase/supabase-js')
  const [file, origin, action] = process.argv.slice(2)
  if (
    !file ||
    !origin ||
    origin !== new URL(process.env.OVERTURE_IMPORT_URL).origin ||
    (!['https:'].includes(new URL(origin).protocol) &&
      !['127.0.0.1', 'localhost'].includes(new URL(origin).hostname))
  )
    throw Error('Pass a reviewed catalog and confirm the operator database origin')
  const client = createClient(origin, process.env.OVERTURE_IMPORT_SERVICE_KEY, {
    auth: { persistSession: false },
  })
  const result = await client.rpc('colde_pending_regions')
  if (result.error) throw Error('Pending region query unavailable')
  const { requests, installed } = result.data
  const catalog = JSON.parse(await readFile(file, 'utf8'))
  const due = planRegions(catalog, requests, installed)
  console.log(JSON.stringify({ requests, due }))
  if (action !== '--apply') return
  const root = resolve('.local-data')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(root, { recursive: true })
  for (const { country, city, release, bbox } of due.slice(0, 3)) {
    try {
      const file = await extractRegion({ country, city, release, bbox }, root)
      await run(
        process.execPath,
        [script('import-overture.mjs'), file, origin, '--coverage'],
        { timeout: 180000 },
      )
      console.log(country, city, release, 'complete')
    } catch {
      console.error(
        country,
        city,
        release,
        'failed. Check the pinned catalog, range support and database configuration.',
      )
      process.exitCode = 1
    }
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await worker()
