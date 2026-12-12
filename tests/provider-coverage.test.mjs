import test from 'node:test'
import assert from 'node:assert/strict'
import { compare } from '../scripts/compare-fsq.mjs'

const place = { id: 'sample', name: 'Cafe One', category: 'Restaurant', lat: 51.5, lon: -0.1, websites: [] }
const region = { country: 'GB', city: 'London', release: '2026-11-18.0', bbox: [-0.12,51.48,-0.08,51.52], places: [place] }
const fsq = { fsq_place_id: '1', name: 'Café Two', country: 'GB', latitude: 51.5, longitude: -0.1,
  date_refreshed: '2026-11-01', role_candidate: true }
const matched = { ...fsq, name: 'CAFE ONE' }

test('OS Places comparison reports overlap, no address export, no invented results', () => {
  assert.equal(compare(region, [], null).fsq, null)
  const result = compare(region, [place], [matched, { ...fsq, fsq_place_id:'3' }])
  assert.equal(result.fsq.overlap, 1)
  assert.equal(result.fsq.additional, 0)
  assert.equal(compare(region, [], [matched]).fsq.additional, 1)
  assert.equal(compare(region, null, [matched]).fsq.additional, null)
  assert.throws(() => compare(region, [], [{ ...matched, email: 'team@example.test' }]))
  assert.equal(JSON.stringify(result).includes('Cafe One'), false)
})

test('reject ambiguous identity, distant places, non-role and stale references', () => {
  for (const rows of [
    [matched, { ...matched, fsq_place_id:'2' }],
    [{ ...matched, latitude: 51.51 }],
    [{ ...matched, role_candidate:false }],
    [{ ...matched, date_refreshed:'2020-01-01' }],
  ]) assert.equal(compare(region, [], rows).fsq.additional, 0)
  const duplicate = { ...place, id:'other', websites:['https://example.test'] }
  assert.equal(compare({ ...region, places:[place, duplicate] }, [], [matched]).fsq.additional, 0)
})
