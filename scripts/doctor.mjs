import nextEnv from '@next/env'
const { loadEnvConfig } = nextEnv
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
loadEnvConfig(root, process.env.NODE_ENV !== 'production', {
  info() {},
  error() {
    console.error('WARNING Environment file could not be loaded')
  },
})
const env = process.env
const report = (status, label) => {
  console.log(status.padEnd(15) + label)
  if (status === 'FAIL') process.exitCode = 1
}
const request = (url, headers) =>
  fetch(url, { headers, signal: AbortSignal.timeout(10000), redirect: 'error' })
const required = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
]
const example = await readFile(resolve(root, '.env.example'), 'utf8')
for (const [, key] of example.matchAll(/^([A-Z][A-Z0-9_]+)=/gm)) {
  const value = env[key]?.trim()
  if (!value) {
    report(required.includes(key) ? 'FAIL' : 'NOT CONFIGURED', key)
    continue
  }
  if (key.endsWith('_URL')) {
    try {
      const u = new URL(value)
      const local = ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname)
      if (
        (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) ||
        u.username ||
        u.password
      )
        throw Error()
      report('PASS', key + ' URL syntax' + (local ? ' (loopback)' : ''))
    } catch {
      report('FAIL', key + ' invalid URL')
    }
  } else if (key === 'SENDER_ENCRYPTION_KEY')
    report(
      Buffer.from(value, 'base64').length === 32 ? 'PASS' : 'FAIL',
      key + ' key length',
    )
  else if (key === 'APPROVED_DELIVERY_COUNTRIES')
    report(
      value.split(',').every((c) => /^[A-Z]{2}$/.test(c.trim()))
        ? 'PASS'
        : 'FAIL',
      key + ' ISO code format',
    )
  else report('NOT TESTED', key + ' present')
}
async function probe(label, callback) {
  try {
    await callback()
  } catch (error) {
    const reason = error.cause?.code || error.name
    report('FAIL', label + ' request or parsing failed (' + reason + ')')
  }
}
if (required.every((k) => env[k]?.trim()))
  await probe('Supabase', async () => {
    const origin = new URL(env.NEXT_PUBLIC_SUPABASE_URL)
    if (
      origin.protocol !== 'https:' &&
      !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)
    )
      throw Error()
    const url = (p) => new URL(p, origin)
    const anon = await request(url('/auth/v1/settings'), {
      apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    })
    report(
      anon.ok ? 'PASS' : 'FAIL',
      'Supabase Auth settings, public key HTTP ' + anon.status,
    )
    const key = env.SUPABASE_SERVICE_ROLE_KEY
    const headers = { apikey: key, Authorization: 'Bearer ' + key }
    const rest = await request(url('/rest/v1/'), {
      ...headers,
      Accept: 'application/openapi+json',
    })
    if (!rest.ok) {
      report('FAIL', 'Service schema HTTP ' + rest.status)
      return
    }
    const schema = await rest.json(),
      paths = schema.paths || {}
    if (!Object.keys(paths).length) {
      report('FAIL', 'PostgREST schema unavailable')
      return
    }
    const sqlDir = resolve(root, 'supabase/migrations')
    const checks = new Set([
      'profiles',
      'campaigns',
      'portfolio_links',
      'daily_stats',
      'emails_sent',
    ])
    for (const file of (await readdir(sqlDir))
      .filter((f) => f.endsWith('.sql'))
      .sort()) {
      const sql = await readFile(resolve(sqlDir, file), 'utf8')
      for (const [, name] of sql.matchAll(/create table public\.(\w+)/gi))
        checks.add(name)
      for (const [, name] of sql.matchAll(
        /create (?:or replace )?function public\.(\w+)\([^)]*\)\s*returns\s+(?!trigger\b)/gi,
      ))
        if (name !== 'colde_admin') checks.add('rpc/' + name)
    }
    const missing = [...checks].filter((name) => !paths['/' + name])
    report(
      missing.length ? 'FAIL' : 'PASS',
      'PostgREST schema contract · ' +
        (missing.length
          ? 'missing ' + missing.join(', ')
          : checks.size + ' resources visible'),
    )
    const columns = await request(
      url(
        '/rest/v1/portfolio_links?select=id,url,description,scan_status,scan_task_id&limit=0',
      ),
      headers,
    )
    report(
      columns.ok ? 'PASS' : 'FAIL',
      'Portfolio contract HTTP ' +
        columns.status +
        (columns.ok ? '' : ' ' + ((await columns.json()).code || '')),
    )
    if (paths['/colde_overture_regions']) {
      const regions = await request(url('/rest/v1/colde_overture_regions?active=eq.true&select=release,row_count&limit=100'),headers)
      if (!regions.ok) report('FAIL','Regional Overture catalog HTTP '+regions.status)
      else {
        const items = await regions.json()
        report(items.length ? 'PASS' : 'NOT CONFIGURED', 'Regional Overture catalog · '+items.length+' active markets sampled')
      }
    } else report('NOT CONFIGURED','Regional Overture catalog absent from service schema')
    if (paths['/colde_senders']) {
      const senders = await request(url('/rest/v1/colde_senders?select=provider&limit=1'), headers)
      if (!senders.ok) report('FAIL','Sender metadata read HTTP '+senders.status)
      else {
        const records = await senders.json()
        report(records.length ? 'PASS' : 'NOT CONFIGURED', records.length
          ? 'Encrypted sender record present. Mailbox authorization not tested.'
          : 'No encrypted sender record found.')
      }
    } else report('NOT TESTED','Encrypted sender store unavailable')
    if (paths['/colde_worker_health']) {
      const r = await request(
        url('/rest/v1/colde_worker_health?select=worker,ran_at'),
        headers,
      )
      if (!r.ok) report('FAIL', 'Worker heartbeat read HTTP ' + r.status)
      else {
        const rows = await r.json()
        for (const worker of ['scheduler', 'tasks']) {
          const last = rows.find((x) => x.worker === worker)?.ran_at
          report(
            last && Date.now() - Date.parse(last) < 3600000
              ? 'PASS'
              : 'WARNING',
            worker + ' last successful invocation ' + (last || 'unrecorded'),
          )
        }
      }
    }
    report(
      'NOT TESTED',
      'PostgreSQL migration history and grants require SQL access',
    )
  })
if (env.GEMINI_API_KEY)
  await probe('Gemini', async () => {
    const model = env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite'
    const r = await request(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(model),
      { 'x-goog-api-key': env.GEMINI_API_KEY },
    )
    report(
      r.ok &&
        (await r.json()).supportedGenerationMethods?.includes('generateContent')
        ? 'PASS'
        : 'FAIL',
      'Gemini model metadata and generation capability HTTP ' + r.status,
    )
  })
if (env.NODE_ENV !== 'production' && env.OVERTURE_SNAPSHOT)
  await probe('Overture snapshot', async () => {
    const data = JSON.parse(await readFile(env.OVERTURE_SNAPSHOT, 'utf8'))
    report(
      Array.isArray(data) &&
        data.length &&
        data.every(
          (r) =>
            r.id &&
            r.country &&
            r.city &&
            r.category &&
            r.attribution &&
            r.release,
        )
        ? 'PASS'
        : 'FAIL',
      'Development-only Overture pilot rows ' + data.length,
    )
  })
report(
  'NOT TESTED',
  'OSM search, Gmail/SMTP consent and delivery, remote scheduler credentials, deployed environment scopes',
)
report(
  'NOT CONFIGURED',
  'Licensed contact enrichment and mailbox verification have no adapter. Manual entry and CSV are supported.',
)
