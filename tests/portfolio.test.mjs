import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizePortfolio } from '../lib/recovery/portfolio.mjs'
import { analyzePortfolio } from '../lib/recovery/portfolio-analysis.mjs'
import { checked } from '../lib/recovery/result.mjs'

test('canonical HTTPS URLs retain paths and query while ignoring fragments', () => {
  assert.equal(
    normalizePortfolio(' Example.com/work?project=A#top '),
    'https://example.com/work?project=A',
  )
  for (const value of [
    '',
    'ftp://sample.example',
    'http://sample.example',
    'https://localhost',
    'https://sample.example:8443',
    'https://me:pass@sample.example',
  ])
    assert.throws(() => normalizePortfolio(value))
})
test('scanner distinguishes missing configuration, inaccessible HTML and invalid output', async (t) => {
  const row = { url: 'https://portfolio.example.test' },
    page = async () => 'Published skills'
  delete process.env.GEMINI_API_KEY
  await assert.rejects(
    analyzePortfolio(row, page),
    (e) => e.code === 'requires_configuration',
  )
  process.env.GEMINI_API_KEY = 'fixture'
  await assert.rejects(
    analyzePortfolio(row, async () => {
      throw Error()
    }),
    (e) => e.code === 'website_inaccessible',
  )
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ candidates: [] }),
  )
  await assert.rejects(analyzePortfolio(row, page), /usable portfolio facts/)
})
test('database errors preserve SQLSTATE for server diagnostics', () => {
  for (const [code, expected] of [
    ['42703', 'DATABASE_MIGRATION_REQUIRED'],
    ['PGRST205', 'DATABASE_MIGRATION_REQUIRED'],
    ['42501', 'DATABASE_ACCESS_DENIED'],
  ])
    assert.throws(
      () => checked({ error: { code, message: 'private fixture detail' } }),
      (e) =>
        e.code === expected &&
        e.cause.code === code &&
        !e.message.includes('private'),
    )
})
