// Requires a fresh, disposable PostgreSQL database and pg in the test runner.
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { Client } = require(process.env.COLDE_TEST_PG_MODULE || 'pg')
const url = new URL(process.env.COLDE_TEST_DB_URL || '')
if (
  !['localhost', '127.0.0.1'].includes(url.hostname) ||
  url.pathname !== '/colde_recovery_test'
)
  throw Error('Expected a loopback database named colde_recovery_test')
const db = new Client({ connectionString: url.href }),
  second = new Client({ connectionString: url.href })
await Promise.all([db.connect(), second.connect()])
try {
  const tables = await db.query(
    "select count(*)::int n from pg_tables where schemaname in ('auth','public')",
  )
  assert.equal(
    tables.rows[0].n,
    0,
    'A newly created empty database is required',
  )
  await db.query(
    `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}',created_at timestamptz default now());create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to authenticated;`,
  )
  await db.query(
    await readFile(
      new URL('../supabase/bootstrap/fresh.sql', import.meta.url),
      'utf8',
    ),
  )
  const dir = new URL('../supabase/migrations/', import.meta.url)
  for (const f of (await readdir(dir)).sort())
    await db.query(await readFile(new URL(f, dir), 'utf8'))
  const owner = '10000000-0000-4000-8000-000000000001'
  await db.query('insert into auth.users(id) values($1)', [owner])
  const insertCampaign = (client) =>
    client.query(
      "insert into campaigns(user_id,name,status,daily_limit) values($1,'Fixture','active',1) returning id",
      [owner],
    )
  const caps = await Promise.allSettled([
    insertCampaign(db),
    insertCampaign(second),
  ])
  assert.equal(caps.filter((r) => r.status === 'fulfilled').length, 1)
  const campaign = caps.find((r) => r.status === 'fulfilled').value.rows[0].id
  await db.query(
    "select colde_save_sender($1,'sender@example.test','gmail','dummy')",
    [owner],
  )
  for (const n of [1, 2]) {
    const email = 'fixture' + n + '@example.test'
    const {
      rows: [c],
    } = await db.query(
      "insert into colde_contacts(user_id,email,business,source,country,kind,reviewed_at,permission) values($1,$2,'Store','customer form','GB','general',now(),'test permission') returning id",
      [owner, email],
    )
    await db.query(
      "insert into colde_jobs(user_id,campaign_id,contact_id,email,subject,body,idempotency_key,purpose) values($1,$2,$3,$4,'Approved','Body',$4,'client_service')",
      [owner, campaign, c.id, email],
    )
  }
  const claim = (client) =>
    client.query(
      "select colde_claim($1,$2,current_date,array['GB'],false) as r",
      [owner, campaign],
    )
  const results = (await Promise.all([claim(db), claim(second)])).map(
    (r) => r.rows[0].r,
  )
  assert.deepEqual(results.map((r) => r.reason).sort(), [
    'claimed',
    'daily_limit',
  ])
  const j = results.find((r) => r.job).job
  assert.equal(
    (await db.query('select count(*)::int n from colde_usage')).rows[0].n,
    1,
  )
  await db.query("select colde_suppress($1,$2,'unsubscribed')", [
    owner,
    j.email,
  ])
  assert.equal(
    (
      await db.query("select colde_dispatch($1,$2,array['GB']) as allowed", [
        j.id,
        j.lease,
      ])
    ).rows[0].allowed,
    false,
  )
  console.log(
    'PASS · fresh bootstrap, all migrations, two independent sessions racing for campaign and delivery allowance, opt-out after claim',
  )
} finally {
  await Promise.all([db.end(), second.end()])
}
