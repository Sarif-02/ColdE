import test from 'node:test'
import assert from 'node:assert/strict'
import { assessMailbox, configuredValidator, verificationStatus, validationAddress } from '../lib/recovery/verification.mjs'

const contact = { email: 'team@example.test', reviewed_at: new Date().toISOString(), permission: 'Documented request', kind: 'general' }
const owner = '12345678-0000-4000-8000-123456789abc'
const env = {
  MAILBOX_VALIDATION_PROVIDER: 'zerobounce',
  ZEROBOUNCE_API_KEY: 'fixture',
  ZEROBOUNCE_OPERATOR_ID: owner,
  SENDGRID_VALIDATION_API_KEY: 'other',
}

test('ZeroBounce is operator-only, no fallback or configuration exposure', () => {
  assert.equal(configuredValidator(owner, env).name, 'ZeroBounce')
  assert.equal(configuredValidator('different', env), null)
  assert.equal(configuredValidator(owner, { ...env, ZEROBOUNCE_API_KEY: '' }), null)
  assert.equal(configuredValidator(owner, { ...env, MAILBOX_VALIDATION_PROVIDER: 'typo' }), null)
  assert.equal(configuredValidator(owner, { ...env, MAILBOX_VALIDATION_DAILY_MAX: 'NaN' }), null)
  assert.equal(configuredValidator(owner, { SENDGRID_VALIDATION_API_KEY: 'fixture' }).name, 'SendGrid')
  assert.equal(configuredValidator(owner, {}), null)
})

test('ZeroBounce only posts to EU API and keeps role catch-all distinct from valid', async () => {
  for (const [status, sub_status, expected] of [
    ['valid', '', 'provider_valid'], ['invalid', '', 'undeliverable'],
    ['valid', 'accept_all', 'catch_all'], ['catch-all', '', 'catch_all'],
    ['do_not_mail', 'role_based_catch_all', 'risky'], ['spamtrap', '', 'risky'],
    ['abuse', '', 'risky'], ['unknown', '', 'unknown'],
  ]) {
    const result = await assessMailbox(contact, configuredValidator(owner, env), async (url, init) => {
      assert.equal(url, 'https://api-eu.zerobounce.net/v2/validate')
      assert.equal(init.method, 'POST')
      assert.equal(init.redirect, 'error')
      assert.equal(init.cache, 'no-store')
      assert.deepEqual(Object.fromEntries(init.body), {
        email: contact.email, api_key: 'fixture', timeout: '10', activity_data: 'false', verify_plus: 'false',
      })
      return Response.json({ status, sub_status, address: contact.email, firstname: 'Discard' })
    })
    assert.equal(result, expected)
  }
})

test('invalid syntax, suppressed, stale and unreviewed contacts never leave ColdE', () => {
  for (const bad of [
    { email: 'a@-error.test' }, { email: 'a.@error.test' }, { email: '.a@example.test' },
    { reviewed_at: new Date(Date.now() + 86400000).toISOString() },
    { reviewed_at: null }, { kind: 'unknown' }, { suppressed: true },
  ]) assert.throws(() => validationAddress({ ...contact, ...bad }))
})

test('catch-all domain signal overrides a positive label', async () => {
  const result = await assessMailbox(contact, configuredValidator(owner, env), async () =>
    Response.json({ status: 'valid', address: contact.email, catchall_domain: true }))
  assert.equal(result, 'catch_all')
})

test('malformed, mismatched and failed checks expose no provider payload or positive result', async () => {
  for (const mock of [
    () => Response.json({ address: 'other@example.test', status: 'valid' }),
    () => Response.json({ error: 'fixture' }),
    () => new Response('fixture', { status: 429 }),
    () => new Response('fixture'),
    () => { throw Error('fixture') },
  ]) await assert.rejects(assessMailbox(contact, configuredValidator(owner, env), mock),
    error => [429, 502].includes(error.status) && !error.message.includes('fixture'))
})

test('provider verdict expires at 30 days, corrupt or future timestamps cannot extend it', () => {
  const now = Date.now()
  const check = { status: 'unknown', checked_at: new Date(now).toISOString() }
  assert.equal(verificationStatus(check, now), 'unknown')
  assert.equal(verificationStatus(check, now + 30 * 86400000), 'expired')
  assert.equal(verificationStatus(check, now - 1), 'expired')
  assert.equal(verificationStatus({}), 'expired')
  assert.equal(verificationStatus(null), 'not_verified')
})
