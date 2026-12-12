import { createHash } from 'node:crypto'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { catalog } from '../lib/recovery/region-catalog.mjs'
import { extractRegion } from './region-worker.mjs'

export function preparationPlan({ due }) {
  if (!Array.isArray(due) || due.length > 3 || new Set(due).size !== due.length)
    throw Error('Invalid preparation batch')
  return due.map(digest => {
    const entry = catalog.find(r => r.digest === digest)
    if (!entry) throw Error('Unapproved region or release')
    return entry
  })
}

export function verifyExtract(entry, { country, city, release, bbox, places, coverage, catalog: source }) {
  const digest = createHash('sha256')
    .update(JSON.stringify([country, city, release, bbox, places])).digest('hex')
  const sum = field => Object.values(coverage || {}).reduce((n, row) => n + row[field], 0)
  if (entry.digest !== digest || entry.count !== places.length ||
      source !== 'https://stac.overturemaps.org/' + entry.release + '/places/catalog.json' ||
      sum('places') !== entry.count || sum('email_field') !== entry.email || sum('role_field') !== entry.role)
    throw Error('Extract differs from the reviewed release')
  // Only the exact reviewed payload and aggregate field totals can enter an artifact.
  return { country, city, release, bbox, places, catalog:source, coverage:{
    total: { places:entry.count, email_field:entry.email, role_field:entry.role },
  } }
}

if (import.meta.main) {
  const queue = JSON.parse(await readFile(process.argv[2], 'utf8'))
  const due = preparationPlan(queue)
  if (process.argv[3] === '--rehearse-mumbai') {
    due.splice(0, due.length, catalog.find(entry => entry.country === 'IN' && entry.city === 'Mumbai'))
  }
  if (due.length) {
    await mkdir('.local-data', { recursive:true })
    await mkdir('.local-data/regional-review')
  }
  for (const entry of due) {
    try {
      const file = await extractRegion(entry, '.local-data')
      if ((await stat(file)).size > 8 * 1024 ** 2) throw Error()
      const extract = verifyExtract(entry, JSON.parse(await readFile(file, 'utf8')))
      await writeFile('.local-data/regional-review/' + entry.digest + '.json', JSON.stringify(extract), { flag:'wx' })
      console.log('Verified', entry.country, entry.city, entry.release, entry.count, entry.digest)
    } catch {
      throw Error('Regional preparation failed or data changed for ' + entry.country + '/' + entry.city)
    }
  }
}
