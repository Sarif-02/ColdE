import test from 'node:test'
import assert from 'node:assert/strict'
import { generateDraft } from '../lib/recovery/draft.js'

test('AI previews use the default model when only a key is configured and respect model overrides', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.headers['x-goog-api-key'], 'fixture-key')
    assert.equal(new URL(url).pathname, '/v1beta/models/' + expected + ':generateContent')
    const text = JSON.stringify({ subject: 'Your menu', body: 'Here is your menu.' })
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] })
  })
  process.env.GEMINI_API_KEY = 'fixture-key'
  delete process.env.GEMINI_MODEL
  let expected = 'gemini-3.5-flash-lite'
  assert.equal((await generateDraft({ isPreview: true })).subject, 'Your menu')
  expected = 'fixture-override'
  process.env.GEMINI_MODEL = expected
  assert.equal((await generateDraft({ isPreview: true })).body, 'Here is your menu.')
})

test('a Gemini quota response gives the writer an actionable error', async (t) => {
  process.env.GEMINI_API_KEY = 'fixture-key'
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 429 }))
  await assert.rejects(generateDraft({ isPreview: true }), {
    status: 429, message: /quota limit/,
  })
})
