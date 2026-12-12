import test from 'node:test'
import assert from 'node:assert/strict'
import * as replies from '../lib/recovery/replies.mjs'
import * as sender from '../lib/recovery/sender.js'
import { encryptSender } from '../lib/recovery/security.mjs'

const job = { thread_id: 'thread-1', message_id: 'sent-1', email: 'recipient@example.test' }
const sent = { id: job.message_id, internalDate: '200', labelIds: ['SENT'] }
test('metadata cannot be enabled by the workflow flag alone', () => {
  const flags = { GMAIL_REPLY_SYNC: 'true', GMAIL_METADATA_APPROVED: 'true' }
  assert.ok(replies.replySyncEnabled(flags))
  assert.equal(replies.replySyncEnabled({}), false)
  for (const name of Object.keys(flags))
    assert.equal(replies.replySyncEnabled({ ...flags, [name]: 'false' }), false)
})

const received = {
  id: 'reply-1',
  internalDate: '201',
  payload: { headers: [{ name: 'From', value: 'Client <recipient@example.test>' }] },
}

test('reject mismatched threads, ambiguous senders and unsent drafts', () => {
  const thread = { id: job.thread_id, messages: [sent, received] }
  assert.ok(replies.hasReply(thread, job))
  assert.equal(replies.hasReply({ ...thread, id: 'unrelated' }, job), false)
  assert.equal(replies.hasReply({ ...thread, messages: [{ ...sent, labelIds: [] }, received] }, job), false)
  for (const change of [
    { labelIds: ['DRAFT'] },
    { internalDate: '200' },
    { payload: { headers: [{ name: 'From', value: '"<recipient@example.test>" <other@example.test>' }] } },
  ]) {
    assert.equal(replies.hasReply({ ...thread, messages: [sent, { ...received, ...change }] }, job), false)
  }
})

test('restrict Gmail metadata to one known thread and selected fields', () => {
  const url = new URL(replies.metadataUrl(job))
  assert.equal(url.origin, 'https://gmail.googleapis.com')
  assert.equal(url.pathname, '/gmail/v1/users/me/threads/thread-1')
  assert.equal(url.searchParams.get('format'), 'metadata')
  assert.deepEqual(url.searchParams.getAll('metadataHeaders'), ['From'])
  assert.equal(url.searchParams.get('fields'), 'id,messages(id,internalDate,labelIds,payload/headers)')
  assert.throws(() => replies.metadataUrl({ ...job, thread_id: '..' }))
  assert.throws(() => replies.metadataUrl({ ...job, message_id: null }))
})

test('reply sync requires explicit opt-in and a granted scope on the same sender connection', () => {
  const connection = {
    provider: 'gmail',
    updated_at: '2026-12-10T01:00:00Z',
    secrets: { scope: 'https://www.googleapis.com/auth/gmail.metadata', replySync: true },
  }
  const sentAt = '2026-12-11T01:00:00Z'
  assert.ok(replies.canCheckReplies(connection, sentAt))
  assert.equal(replies.canCheckReplies(connection, '2026-12-09T01:00:00Z'), false)
  assert.equal(replies.canCheckReplies(connection, null), false)
  assert.equal(replies.canCheckReplies({ ...connection, secrets: { ...connection.secrets, replySync: false } }, sentAt), false)
  assert.equal(replies.canCheckReplies({ ...connection, secrets: { ...connection.secrets, scope: '' } }, sentAt), false)
})

test('revoke only the signed-in Google sender, keep credentials out of URLs, and report failures', async t => {
  process.env.SENDER_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString('base64')
  const ciphertext = encryptSender('user-a', { refresh: 'test-refresh' })
  const row = { provider: 'gmail', ciphertext }
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 200 }))
  assert.equal(await sender.revokeGoogleSender(row, 'user-b'), false)
  assert.equal(await sender.revokeGoogleSender({ ...row, provider: 'smtp' }, 'user-a'), true)
  assert.equal(mock.mock.callCount(), 0)
  assert.equal(await sender.revokeGoogleSender(row, 'user-a'), true)
  const [url, init] = mock.mock.calls[0].arguments
  assert.equal(url, 'https://oauth2.googleapis.com/revoke')
  assert.equal(init.method, 'POST')
  assert.equal(init.redirect, 'error')
  assert.equal(init.body.get('token'), 'test-refresh')
  mock.mock.mockImplementation(async () => { throw Error('timeout') })
  assert.equal(await sender.revokeGoogleSender(row, 'user-a'), false)
})
