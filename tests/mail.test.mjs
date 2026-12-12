import test from 'node:test'
import assert from 'node:assert/strict'
import { encryptSender } from '../lib/recovery/security.mjs'
import { accessToken, prepareDelivery } from '../lib/recovery/sender.js'
import { workOne } from '../lib/recovery/worker.js'
import { optoutUrl, optoutIdentity } from '../lib/recovery/unsubscribe.js'
import Stripe from 'stripe'

const user = '10000000-0000-4000-8000-000000000000'
const job = {
  id: 'job',
  user_id: user,
  lease: 'lease',
  subject: 'Approved subject',
  body: 'Approved text',
  email: 'recipient@example.test',
}
process.env.SENDER_ENCRYPTION_KEY = Buffer.alloc(32, 93).toString('base64')
process.env.UNSUBSCRIBE_SECRET = 'test-secret-for-local-tests'
process.env.NEXT_PUBLIC_APP_URL = 'https://fixture.example.test'
process.env.APPROVED_DELIVERY_COUNTRIES = 'GB'
function fixture(plan = 'starter') {
  const calls = []
  const secrets = {
    access: 'test-token',
    refresh: 'test-refresh',
    scope: 'https://www.googleapis.com/auth/gmail.send',
    expires: Date.now() + 360000,
  }
  const sender = {
    provider: 'gmail',
    email: 'sender@example.test',
    ciphertext: encryptSender(user, secrets),
  }
  const db = {
    from(table) {
      const query = {
        select() {
          return query
        },
        eq() {
          return query
        },
        maybeSingle() {
          if (table === 'colde_subscriptions')
            return { data: { plan, status: 'active', expires_at: new Date(Date.now() + 86400000).toISOString() } }
          return { data: sender }
        },
        update(value) {
          calls.push([table, value])
          return query
        },
      }
      return query
    },
    rpc(name, args) {
      calls.push([name, args])
      return {
        data: name === 'colde_claim' ? { reason: 'claimed', job } : true,
      }
    },
  }
  return { db, calls, sender: { ...sender, secrets } }
}
test('active discovery beta cannot claim or send a message', async (t) => {
  const { db, calls } = fixture('beta')
  const transport = t.mock.method(globalThis, 'fetch', async () => { throw Error('Unexpected provider request') })
  assert.equal(await workOne(db, user, null, false), 'beta_delivery_disabled')
  assert.equal(transport.mock.callCount(), 0)
  assert.deepEqual(calls, [])
})
test('approved worker prepares a plain-text message and records Gmail IDs after dispatch', async (t) => {
  const { db, calls } = fixture()
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(
      url,
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    )
    const mime = Buffer.from(
      JSON.parse(options.body).raw,
      'base64url',
    ).toString()
    assert.match(mime, /text\/plain/)
    assert.match(mime, /recipient@example.test/)
    assert.match(mime, /Approved subject/)
    return Response.json({
      id: 'provider-message',
      threadId: 'provider-thread',
    })
  })
  assert.equal(await workOne(db, user, null, false), 'sent')
  assert.deepEqual(
    calls.map((x) => x[0]),
    ['colde_claim', 'colde_dispatch', 'colde_finish'],
  )
  assert.equal(calls[2][1].p_thread, 'provider-thread')
})
test('uncertain provider outcome is held after dispatch', async (t) => {
  const { db, calls } = fixture()
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('simulated lost response')
  })
  assert.equal(await workOne(db, user, null, false), 'provider_outcome_unknown')
  assert.equal(calls.at(-1)[1].status, 'uncertain')
})
test('revoked refresh token disconnects only the matching stored credential', async (t) => {
  const { db, calls, sender } = fixture()
  sender.secrets.expires = 0
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: 'invalid_grant' }, { status: 400 }),
  )
  await assert.rejects(accessToken(db, user, sender), /authorization/)
  assert.deepEqual(calls[0], [
    'colde_forget_sender',
    { p_user: user, p_cipher: sender.ciphertext },
  ])
})
test('missing SMTP approval blocks transport before any network call', async () => {
  const { db } = fixture()
  db.from = () => {
    const q = {
      select: () => q,
      eq: () => q,
      maybeSingle: () => ({
        data: {
          provider: 'smtp',
          email: 'account@example.test',
          ciphertext: encryptSender(user, {
            host: 'unapproved.example.test',
            port: 465,
            pass: 'test',
            user: 'account@example.test',
          }),
        },
      }),
    }
    return q
  }
  await assert.rejects(prepareDelivery(db, job), /approved SMTP host/)
})
test('unsubscribe token is scoped and rejects changed contents', () => {
  const token = new URL(optoutUrl(user, job.email)).searchParams.get('token')
  assert.deepEqual(optoutIdentity(token), { id: user, email: job.email })
  assert.equal(optoutIdentity(token.slice(0, -6) + 'AAAAAA'), null)
})
test('Stripe accepts an authentic test signature and rejects a changed payload', () => {
  const signatureSecret = 'whsec_fixture'
  const stripe = new Stripe('sk_test_fixture')
  const body = JSON.stringify({
    id: 'evt_test',
    object: 'event',
    livemode: false,
  })
  const signature = stripe.webhooks.generateTestHeaderString({
    payload: body,
    secret: signatureSecret,
  })
  assert.equal(
    stripe.webhooks.constructEvent(body, signature, signatureSecret).id,
    'evt_test',
  )
  assert.throws(() =>
    stripe.webhooks.constructEvent(body + ' ', signature, signatureSecret),
  )
})

test('Gmail refuses dispatch and the worker records a definitive failure', async t=>{
  const {db,calls}=fixture()
  t.mock.method(globalThis,'fetch', async()=>new Response(null,{status:403}))
  assert.equal(await workOne(db,user,null,false),'sender_provider_restricted')
  assert.equal(calls.at(-1)[0],'colde_rejected')
})
