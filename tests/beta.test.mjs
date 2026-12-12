import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import {
  entitlement, quota, taskMeter, reserveBeta, inviteDigest, betaDays, grantBeta, betaPlan,
} from '../lib/recovery/beta.mjs'

const future = '2099-01-01T00:00:00.000Z'
const active = { plan: 'beta', status: 'active', expires_at: future }
test('only live, explicitly activated access works, including existing owner Starter', () => {
  for (const plan of ['starter','growth','pro','beta']) {
    assert.equal(entitlement({ ...active, plan }).status, 'active')
  }
  for (const record of [null, { ...active, plan: 'unknown' },
    { ...active, status: 'trialing', plan: 'pro' },
    { ...active, status: 'revoked' }, { ...active, expires_at: 'invalid' },
    { ...active, expires_at: new Date(0).toISOString() }]) {
    assert.notEqual(entitlement(record).status, 'active')
  }
})

test('grants cannot replace owner or billing records, or reuse an old invite after revocation', async () => {
  const db = {
    from: () => db, select: () => db, eq: () => db,
    maybeSingle: async () => ({ data: db.current }),
  }
  for (const current of [
    { ...active, plan: 'starter' }, { ...active, customer_id: 'billing-owner' },
    { ...active, status: 'trialing', plan: 'growth' }, { ...active, subscription_id: 'billing-sub' },
  ]) {
    db.current = current
    await assert.rejects(grantBeta(db, 'admin', 'tester', 30), { status: 409 })
  }
  db.current = { ...active, status: 'revoked' }
  await assert.rejects(grantBeta(db, 'admin', 'tester', 30, true), { status: 409 })
  await assert.rejects(grantBeta(db, 'admin', 'admin', 30), { status: 403 })
})

test('beta plan blocks a second active campaign and delivery, and browser roles cannot forge grants or usage', async () => {
  const db = new PGlite()
  const id = crypto.randomUUID()
  const query = (sql, values = []) => db.query(sql, values)
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create function auth.uid() returns uuid language sql as $$select '${id}'::uuid$$;
      grant usage on schema auth to authenticated;
      create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,created_at timestamptz default now());`)
    await db.exec(await readFile(new URL('../supabase/bootstrap/fresh.sql', import.meta.url), 'utf8'))
    const migrations = new URL('../supabase/migrations/', import.meta.url)
    for (const file of (await readdir(migrations)).sort())
      await db.exec(await readFile(new URL(file, migrations), 'utf8'))
    await query("insert into auth.users(id,raw_user_meta_data) values($1,'{\"role\":\"admin\"}')", [id])
    assert.equal((await query('select role from profiles')).rows[0].role, 'user')
    await db.exec('set role service_role')
    await query('insert into colde_plans(id,price,campaigns,emails) values ($1,$2,$3,$4)',
      [betaPlan.id, betaPlan.price, betaPlan.campaigns, betaPlan.emails])
    await query("insert into colde_subscriptions(user_id,plan,status,expires_at) values($1,'beta','active',now()+interval '1 day')", [id])
    const campaignSql = "insert into campaigns(user_id,name,status,daily_limit) values($1,'Review','active',1) returning id"
    await db.exec('set role authenticated')
    const campaign = (await query(campaignSql, [id])).rows[0].id
    await assert.rejects(query(campaignSql, [id]), /allowance/)
    for (const role of ['authenticated', 'anon']) {
      await db.exec('set role ' + role)
      for (const command of [
        "update colde_subscriptions set plan='pro'", "update colde_plans set emails=100",
        "update colde_audit set action='beta_granted'", "delete from colde_rate_buckets",
        "select colde_trial_plan($1,'pro')", "select colde_queue_discovery($1)",
      ]) await assert.rejects(query(command, command.includes('$1') ? [id] : []), /permission denied/)
    }
    await db.exec('set role service_role')
    await query("select colde_save_sender($1,'sender@example.test','gmail','fixture')", [id])
    const contact = (await query(`insert into colde_contacts(user_id,email,business,source,country,kind,reviewed_at,permission)
      values($1,'role@example.test','Fixture','source','GB','general',now(),'permission') returning id`, [id])).rows[0].id
    await query(`insert into colde_jobs(user_id,campaign_id,contact_id,email,subject,body,idempotency_key,purpose)
      values($1,$2,$3,'role@example.test','Preview','Text','test','client_service')`, [id,campaign,contact])
    const decision = (await query("select colde_claim($1,$2,current_date,array['GB'],true) result", [id,campaign])).rows[0].result
    assert.equal(decision.reason, 'monthly_limit')
  } finally {
    await db.close()
  }
})

test('beta meters charge every external attempt and discovery page, excluding manual drafts', async () => {
  assert.equal(taskMeter('portfolio_scan', {}), 'ai')
  assert.equal(taskMeter('draft', {}), 'ai')
  assert.equal(taskMeter('draft', { emailType:'manual' }), null)
  assert.equal(taskMeter('discovery', { after:'bookmark' }), 'discovery')
  assert.equal(quota('discovery', { BETA_DISCOVERY_DAILY:'0' }), 0)
  assert.equal(quota('ai', { BETA_AI_DAILY:'12' }), 12)
  assert.equal(quota('ai', { BETA_AI_DAILY:'-1' }), 0)
  const db = { rpc: async (fn, args) => {
    assert.equal(fn, 'colde_rate')
    assert.match(args.p_bucket, /^id:beta:ai:\d{4}-\d\d-\d\d$/)
    assert.equal(args.p_seconds, 86400)
    return { data: false }
  }}
  await assert.rejects(reserveBeta(db, 'id', 'ai'), { status: 429 })
})

test('invite codes bind to the verified email and the authorized duration', () => {
  const digest = inviteDigest('a@example.test', 'token', 15)
  assert.equal(digest, inviteDigest(' A@EXAMPLE.TEST ', 'token', 15))
  assert.notEqual(digest, inviteDigest('b@example.test', 'token', 15))
  assert.notEqual(digest, inviteDigest('a@example.test', 'token', 60))
  assert.notEqual(digest, inviteDigest('a@example.test', 'other', 15))
  for (const days of [0, 366, 1.5, '1', null]) assert.throws(() => betaDays(days))
  assert.equal(betaDays(45), 45)
})
