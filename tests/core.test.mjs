import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateSchedule, nextWindowTick } from '../lib/recovery/schedule.mjs'
import { emailAddress, readContacts } from '../lib/recovery/contacts.mjs'
import { classifyWebsite } from '../lib/recovery/website.mjs'
import { hasReply } from '../lib/recovery/replies.mjs'
import {
  cronAuthorized,
  encryptSender,
  decryptSender,
} from '../lib/recovery/security.mjs'
const campaign = {
  status: 'active',
  timezone: 'America/New_York',
  duration_start: '2026-03-01',
  duration_end: '2026-11-30',
  send_time_start: '09:00:00',
  send_time_end: '17:00',
  send_monday: true,
  send_sunday: true,
  daily_limit: 2,
}
function reason(date, changes = {}) {
  return evaluateSchedule({ ...campaign, ...changes }, new Date(date)).reason
}
test('local start, inclusive end date and exclusive closing minute', () => {
  assert.equal(reason('2026-03-01T14:00Z'), 'eligible')
  assert.equal(reason('2026-11-30T21:59Z'), 'eligible')
  assert.equal(reason('2026-11-30T22:00Z'), 'outside_window')
  assert.equal(reason('2026-02-28T14:00Z'), 'before_start')
  assert.equal(reason('2026-12-01T15:00Z'), 'after_end')
})
test('DST transition, midnight and overnight opening weekday', () => {
  assert.equal(reason('2026-03-08T13:00Z'), 'eligible')
  assert.equal(reason('2026-11-01T13:00Z'), 'outside_window')
  const night = {
    send_time_start: '22:00',
    send_time_end: '02:00',
    send_monday: false,
  }
  assert.equal(reason('2026-03-09T04:00Z', night), 'eligible')
  assert.equal(reason('2026-03-09T06:00Z', night), 'weekday_disabled')
})
test('malformed and missing scheduling configuration blocks execution', () => {
  for (const [change, expected] of [
    [{ timezone: 'bad' }, 'timezone_invalid'],
    [{ duration_start: null }, 'date_range_invalid'],
    [{ daily_limit: 0 }, 'daily_limit_invalid'],
    [{ send_time_start: '25:00' }, 'window_invalid'],
  ])
    assert.equal(reason('2026-03-01T14:00Z', change), expected)
})
test('cron and encrypted sender records fail closed', () => {
  assert.equal(cronAuthorized(new Request('https://local'), ''), false)
  assert.equal(
    cronAuthorized(
      new Request('https://local', {
        headers: { authorization: 'Bearer fixture' },
      }),
      'fixture',
    ),
    true,
  )
  process.env.SENDER_ENCRYPTION_KEY = Buffer.alloc(32, 12).toString('base64')
  const data = encryptSender('tenant-a', { refresh: 'test-value' })
  assert.deepEqual(decryptSender('tenant-a', data), { refresh: 'test-value' })
  assert.throws(() => decryptSender('tenant-b', data))
})
test('CSV supports mapped headers and quoted fields, rejects invalid rows', () => {
  const csv =
    'name,address,country,source\r\n"Bakery, Ltd.",Team@example.test,United Kingdom,customer form'
  const [c] = readContacts(csv, { business: 'name', email: 'address' })
  assert.deepEqual(
    [c.email, c.country, c.business, c.kind],
    ['team@example.test', 'GB', 'Bakery, Ltd.', 'unknown'],
  )
  assert.throws(() => readContacts(csv.replace('Team@example.test', 'bad')))
  assert.throws(() => emailAddress('one@example.test,another@example.test'))
})
test('website classifications record evidence and missing metadata', () => {
  assert.equal(classifyWebsite([]).status, 'unconfirmed')
  assert.equal(
    classifyWebsite(['https://facebook.com/example']).status,
    'social_media_only',
  )
  assert.equal(
    classifyWebsite(['https://www.yelp.com/example']).status,
    'third_party_listing_only',
  )
  assert.equal(
    classifyWebsite(['https://example.test']).status,
    'independent_website',
  )
  assert.equal(
    classifyWebsite([], {
      status: 'no_website_found',
      source: 'Dated owner confirmation',
    }).confidence,
    'reviewed',
  )
})
test('reply requires the outbound message, the same thread and a later message from the recipient', () => {
  const job = { thread_id: 't1', message_id: 'm1', email: 'client@example.test' }
  const sent = { id: 'm1', internalDate: '100', labelIds: ['SENT'] }
  const incoming = {
    id: 'm2',
    internalDate: '101',
    payload: {
      headers: [{ name: 'From', value: 'Client <client@example.test>' }],
    },
  }
  assert.ok(hasReply({ id: 't1', messages: [sent, incoming] }, job))
  assert.equal(hasReply({ id: 't1', messages: [incoming] }, job), false)
  assert.equal(
    hasReply({ id: 't1', messages: [sent, { ...incoming, internalDate: '99' }] }, job),
    false,
  )
})

import { validRelayEvent } from '../lib/recovery/events.mjs'
import { createHmac } from 'node:crypto'
test('bounce events require a current authenticated notification', () => {
  const raw = '{"event_id":"fixture"}',
    ts = '1800000000',
    key = 'test-key'
  const sig = createHmac('sha256', key)
    .update(ts + '.' + raw)
    .digest('hex')
  assert.ok(validRelayEvent(raw, ts, sig, key, 1800000000000))
  assert.equal(validRelayEvent(raw + ' ', ts, sig, key, 1800000000000), false)
  assert.equal(validRelayEvent(raw, ts, sig, key, 1800001000000), false)
})

test('next eligible tick respects future start dates and DST', () => {
  assert.equal(
    nextWindowTick(
      { ...campaign, duration_start: '2026-11-30' },
      new Date('2026-03-08T07:00Z'),
    ),
    '2026-11-30T14:00:00.000Z',
  )
  assert.equal(nextWindowTick({ ...campaign, status: 'paused' }), null)
})
