import test from 'node:test'
import { planRegions } from '../scripts/region-worker.mjs'

test('operator queues use approved boundaries and cannot downgrade active releases', () => {
  const entry = {
    country: 'GB',
    city: 'London',
    bbox: [-0.13, 51.5, -0.12, 51.51],
    release: '2026-11-18.0',
  }
  const request = { country: 'GB', city_key: 'london' }
  assert.deepEqual(planRegions([entry], [request], []), [entry])
  assert.deepEqual(planRegions([entry], [], []), [])
  assert.deepEqual(
    planRegions(
      [{ ...entry, refresh: true }],
      [request],
      [{ ...request, release: '2026-12-01.0' }],
    ),
    [],
  )
  assert.throws(() => planRegions([{ ...entry, bbox: [-10, 0, 10, 1] }], [request], []))
  assert.throws(() => planRegions([{ ...entry, city: '../test' }], [request], []))
})
import assert from 'node:assert/strict'
import { countryCode, readContacts } from '../lib/recovery/contacts.mjs'
import { markets } from '../lib/recovery/result.mjs'
import { classifyWebsite } from '../lib/recovery/website.mjs'
import { assessMailbox } from '../lib/recovery/verification.mjs'

test('linked imports accept a saved ID but never take permission from CSV', () => {
  const csv =
    'email,country,business,source,businessId,permission\ninfo@example.test,GB,Test,contract,00000000-0000-0000-0000-000000000001,forged'
  const [row] = readContacts(csv)
  assert.equal(row.business_id, '00000000-0000-0000-0000-000000000001')
  assert.equal(row.permission, undefined)
  assert.throws(() => readContacts(csv.replace('00000000-', '')))
})
test('India is discoverable, country wildcards and unreviewed delivery markets stay closed', () => {
  assert.equal(countryCode('India'), 'IN')
  const previous = process.env.APPROVED_DELIVERY_COUNTRIES
  try {
    process.env.APPROVED_DELIVERY_COUNTRIES = 'US,*,ZZ,IN,GB,XY'
    assert.deepEqual(markets(), ['US', 'GB'])
  } finally {
    if (previous === undefined) delete process.env.APPROVED_DELIVERY_COUNTRIES
    else process.env.APPROVED_DELIVERY_COUNTRIES = previous
  }
})

test('regional social and hosted websites keep their evidence channel', () => {
  assert.equal(
    classifyWebsite(['https://shop.carrd.co']).evidence[0].channel,
    'hosted website',
  )
  assert.equal(
    classifyWebsite(['https://www.zomato.com/mumbai/test']).status,
    'third_party_listing_only',
  )
  assert.equal(classifyWebsite(['https://www.facebook.com./shop']).status, 'social_media_only')
})

test('provider output is distinct from authorization, rejects stale or suppressed data', async () => {
  let calls = 0
  const mock = async () => {
    calls++
    return Response.json({ result: { verdict: 'Risky' } })
  }
  const contact = {
    email: 'team@example.test',
    reviewed_at: new Date().toISOString(),
    permission: 'Explicitly requested response',
    kind: 'general',
  }
  for (const record of [
    null,
    { ...contact, suppressed: true },
    { ...contact, permission: null },
    { ...contact, reviewed_at: '2024-01-01' },
  ])
    await assert.rejects(assessMailbox(record, 'test', mock))
  assert.equal(calls, 0)
  assert.equal(await assessMailbox(contact, 'test', mock), 'risky')
  assert.equal(
    await assessMailbox(contact, 'test', async () =>
      Response.json({ result: { verdict: 'Invalid' } }),
    ),
    'undeliverable',
  )
  assert.equal(
    await assessMailbox(contact, 'test', async () =>
      Response.json({ result: { verdict: 'Valid' } }),
    ),
    'provider_valid',
  )
  await assert.rejects(
    assessMailbox(contact, 'test', async () => new Response('', { status: 429 })),
  )
})
