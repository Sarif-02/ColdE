import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { catalog, pendingRegions } from '../lib/recovery/region-catalog.mjs'
import { preparationPlan, verifyExtract } from '../scripts/prepare-regions.mjs'

test('the preparation allowlist contains exactly the twelve reviewed releases', async () => {
  const migration = await readFile(new URL('../supabase/migrations/202612120001_discovery_plans.sql', import.meta.url), 'utf8')
  assert.equal(catalog.length, 12)
  assert.equal(new Set(catalog.map(r => r.digest)).size, 12)
  assert.equal(catalog.reduce((n, r) => n + r.count, 0), 6564)
  for (const r of catalog) {
    assert.equal(r.release, '2026-11-18.0')
    assert.ok(migration.includes("'" + r.digest + "'," + r.count + ','))
  }
})

test('pending response withholds customer input and skips installed or unapproved requests', () => {
  const requests = catalog.map(r => ({ country:r.country, city_key:r.city.toLowerCase() }))
  const unknown = { country: 'GB', city_key: 'not-approved' }
  assert.deepEqual(pendingRegions({ requests:[unknown,requests[0]], installed:[requests[0]] }),
    { due: [], awaitingReview: 1 })
  const result = pendingRegions({ requests:[...requests,unknown], installed:[] })
  assert.deepEqual(result.due, catalog.slice(0,3).map(r => r.digest))
  assert.equal(JSON.stringify(result).includes(unknown.city_key), false)
  assert.deepEqual(preparationPlan(result),catalog.slice(0,3))
  assert.throws(() => pendingRegions({ requests }))
  assert.throws(() => preparationPlan({ due:[catalog[0].digest,'unapproved'] }))
  assert.throws(() => preparationPlan({ due:[catalog[0].digest,catalog[0].digest] }))
  assert.throws(() => preparationPlan({ due:catalog.map(r => r.digest) }))
})

test('a changed extract never reaches the review artifact', () => {
  const approved = catalog[0]
  assert.throws(() => verifyExtract(approved, { ...approved, places:[] }))
  assert.throws(() => verifyExtract(approved, { ...approved, release:'2027-01-01.0', places:[] }))
})
