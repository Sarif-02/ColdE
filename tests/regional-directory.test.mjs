import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { searchDirectory } from '../lib/recovery/directory.js'

test('regional imports preserve the active release on failure and restrict catalog access', async () => {
  const db = new PGlite()
  const first = '2026-11-18.0'
  const newer = '2026-12-16.0'
  const place = {
    id: 'fixture',
    name: 'Test bakery',
    category: 'Bakery',
    lon: 0,
    lat: 0,
    websites: [],
    sources: [{ dataset: 'Fixture' }],
  }
  const load = (version, rows, hash = 'a') =>
    db.query('select colde_import_overture($1,$2,$3,$4,$5,$6) as n', [
      'GB',
      'Bristol',
      version,
      '[-1,-1,1,1]',
      hash.repeat(64),
      JSON.stringify(rows),
    ])
  const active = async () =>
    (await db.query('select release from colde_overture_regions where active'))
      .rows
  try {
    await db.exec(
      'create role anon; create role authenticated; create role service_role bypassrls;',
    )
    await db.exec(
      await readFile(
        new URL(
          '../supabase/migrations/202612040001_overture_regions.sql',
          import.meta.url,
        ),
        'utf8',
      ),
    )
    await db.exec('set role service_role')
    assert.equal((await load(first, [place])).rows[0].n, 1)
    await load(first, [place])
    await assert.rejects(load(first, [place], 'b'), /checksum/)
    await assert.rejects(
      load(newer, [place, { ...place, id: 'outside', lat: 2 }]),
      /coordinates/,
    )
    assert.deepEqual(await active(), [{ release: first }])
    await load(newer, [place])
    await load(first, [place])
    assert.deepEqual(await active(), [{ release: newer }])
    assert.equal(
      (await db.query('select count(*)::int n from colde_overture_places'))
        .rows[0].n,
      2,
    )
    await db.exec('reset role; set role authenticated')
    await assert.rejects(load(newer, [place]), /permission denied/)
    await assert.rejects(
      db.query('select * from colde_overture_places'),
      /permission denied/,
    )
    await db.exec('reset role; set role anon')
    await assert.rejects(
      db.query('select * from colde_overture_regions'),
      /permission denied/,
    )
  } finally {
    await db.close()
  }
})

test('Overpass capacity errors identify the independent regional fallback and respect rate limits', async (t) => {
  const selection = {
    provider: 'osm',
    country: 'GB',
    city: 'Bristol',
    category: 'Bakery',
  }
  process.env.OSM_GEOCODER_URL = 'https://geocoder.fallback.test/'
  process.env.OSM_OVERPASS_URL = 'https://overpass.fallback.test/'
  let status = 502
  t.mock.method(globalThis, 'fetch', async (url) =>
    new URL(url).hostname.startsWith('geocoder.')
      ? Response.json([{ lat: 51.45, lon: -2.59 }])
      : new Response(null, { status }),
  )
  let reads = 0
  const db = {
    from() {
      reads++
      return {
        select() {
          return this
        },
        eq() {
          return this
        },
        order() {
          return this
        },
        maybeSingle() {
          return { data: { release: '2026-11-18.0' } }
        },
        limit() {
          return {
            data: [
              {
                id: 'sample',
                name: 'Example',
                sources: [{ dataset: 'Example' }],
                websites: [],
              },
            ],
          }
        },
      }
    },
  }
  const result = await searchDirectory(db, selection)
  assert.match(result.notice, /502.*Overture/)
  assert.equal(result.businesses[0].classification.status, 'unconfirmed')
  status = 429
  await assert.rejects(searchDirectory(db, selection), /rate limit/)
  assert.equal(reads, 2)
})
