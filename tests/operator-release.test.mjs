import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

test('owner grant, scoped mailbox test and reversible regional activation', async () => {
  const db = new PGlite()
  const owner = '10000000-1111-4111-8111-111111111111'
  const user = '20000000-1111-4111-8111-111111111111'
  const one = async (query, params = []) => (await db.query(query, params)).rows[0]
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create function auth.uid() returns uuid language sql as $$select null::uuid$$;
      create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb,
        created_at timestamptz default now(), email_confirmed_at timestamptz);`)
    await db.exec(await readFile(new URL('../supabase/bootstrap/fresh.sql', import.meta.url), 'utf8'))
    const migrations = new URL('../supabase/migrations/', import.meta.url)
    for (const name of (await readdir(migrations)).sort())
      await db.exec(await readFile(new URL(name, migrations), 'utf8'))
    const grant = await readFile(new URL('../supabase/operations/grant-owner-test.sql', import.meta.url), 'utf8')
    await db.query('insert into auth.users(id,email_confirmed_at) values ($1,now()),($2,now())', [owner,user])
    await db.query("update profiles set role='admin' where id=$1", [owner])
    for (const id of [user,owner,owner]) await db.exec(grant.replaceAll(":'owner_id'", "'" + id + "'"))
    assert.equal((await one('select count(*)::int n from colde_subscriptions')).n, 1)
    assert.equal((await one("select count(*)::int n from colde_audit where action='owner_test_starter_30d'")).n, 1)
    assert.equal((await one('select colde_workspace_pipeline($1) p', [owner])).p.owner_test, true)
    await db.query("insert into colde_senders(user_id,email,provider,ciphertext) values($1,'sender@example.test','gmail','fixture')", [owner])
    const c = await one("insert into colde_contacts(user_id,email,business,country,source,kind,permission,reviewed_at) values($1,'receipt@example.test','Test','ZZ','Test','unknown','Requested test',now()) returning id",[owner])
    const j = await one("insert into colde_jobs(user_id,contact_id,email,subject,body,purpose,idempotency_key) values($1,$2,'receipt@example.test','ColdE production Gmail test','Test','requested_information','test') returning id",[owner,c.id])
    const claim = async () => (await one('select colde_claim_mailbox_test($1) r',[j.id])).r.reason
    assert.equal(await claim(), 'test_unavailable')
    await db.query("insert into colde_audit(user_id,record_id,action) values($1,$2,'mailbox_test_authorized')",[owner,j.id])
    assert.equal(await claim(), 'claimed')
    assert.equal(await claim(), 'test_unavailable')
    assert.equal((await one('select count(*)::int n from colde_usage')).n, 1)
    const place = JSON.stringify([{id:'one',name:'One',category:'Cafe',lon:0,lat:0,websites:[],sources:[{dataset:'Fixture'}]}])
    for (const release of ['2026-11-18.0','2026-12-01.0'])
      await db.query("select colde_import_overture('GB','Bristol',$1,'[-1,-1,1,1]',$2,$3)", [release,'a'.repeat(64),place])
    await db.query("select colde_activate_region('GB','Bristol','2026-11-18.0')")
    assert.equal((await one('select release from colde_overture_regions where active')).release,'2026-11-18.0')
    await db.exec('set role authenticated')
    await assert.rejects(claim, /permission denied/)
    await assert.rejects(db.query('select * from colde_overture_contacts'), /permission denied/)
    await assert.rejects(db.query("select colde_activate_region('GB','Bristol','2026-12-01.0')"), /permission denied/)
  } finally { await db.close() }
})
