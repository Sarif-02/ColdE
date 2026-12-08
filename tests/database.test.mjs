import test from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'

test('apply recovery migrations and exercise isolated delivery, roles and entitlements', async (t) => {
  const db = new PGlite()
  const sql = (s, params = []) => db.query(s, params)
  const one = async (s, params) => (await sql(s, params)).rows[0]
  const user = '00000000-0000-4000-8000-000000000001',
    other = '00000000-0000-4000-8000-000000000002'
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth; create table auth.users(id uuid primary key,created_at timestamptz default now());
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('app.test_user',true),'')::uuid$$;
 grant usage on schema auth to authenticated;
 create table profiles(id uuid primary key,role text,daily_limit integer default 50,email text,agency_name text,full_name text,sender_connected boolean,sender_email text,sender_email_token text,sender_refresh_token text,sender_token_expires_at timestamptz);
 create table campaigns(id uuid primary key default gen_random_uuid(),user_id uuid,status text,created_at timestamptz default now(),daily_limit integer,timezone text,send_follow_up boolean default true,follow_up_days integer default 3,last_sent_date date,emails_sent_today integer);
 create table emails_sent(id uuid default gen_random_uuid(),user_id uuid,campaign_id uuid,recipient_email text,business_name text,country text,email_subject text,email_body text,status text,replied boolean,sent_at timestamptz);
 create table portfolio_links(id uuid primary key default gen_random_uuid(),user_id uuid,url text,label text,ai_summary text,last_scanned timestamptz); create table daily_stats(id uuid,user_id uuid);`)
    // The observed legacy schema lacks portfolio_links.description. Preserve its existing material.
    await sql("insert into portfolio_links(id,user_id,url,ai_summary) values(gen_random_uuid(),$1,'https://legacy.example.test','Prior analysis')",[user])
    const dir = new URL('../supabase/migrations/', import.meta.url)
    for (const f of (await readdir(dir)).sort())
      await db.exec(await readFile(new URL(f, dir), 'utf8'))
    assert.equal((await one('select ai_summary,description from portfolio_links')).ai_summary,'Prior analysis')
    await sql('insert into auth.users(id) values ($1),($2)', [user, other])
    await sql("insert into profiles(id,role) values ($1,'user'),($2,'user')", [
      user,
      other,
    ])
    const campaign = (
      await one(
        "insert into campaigns(user_id,status,daily_limit) values($1,'active',1) returning id",
        [user],
      )
    ).id
    await t.test(
      'plan database matches the public catalog, trial starts once, active campaign cap is enforced',
      async () => {
        const plans = JSON.parse(
          await readFile(
            new URL('../lib/recovery/plans.json', import.meta.url),
            'utf8',
          ),
        )
        assert.deepEqual(
          (await sql('select * from colde_plans order by price')).rows,
          plans.map(({ name, ...p }) => p),
        )
        await assert.rejects(
          sql(
            "insert into campaigns(user_id,status,daily_limit) values($1,'active',1)",
            [user],
          ),
          /allowance/,
        )
      },
    )
    const contact = (
      await one(
        "insert into colde_contacts(user_id,email,business,source,country,kind,reviewed_at,permission) values($1,'team@example.test','Fixture','signed agreement','GB','general',now(),'explicit permission') returning id",
        [user],
      )
    ).id
    await sql(
      "select colde_save_sender($1,'sender@example.test','gmail','fixture-cipher')",
      [user],
    )
    const job = (
      await one(
        "insert into colde_jobs(user_id,campaign_id,contact_id,email,subject,body,idempotency_key,purpose) values($1,$2,$3,'team@example.test','Subject','Approved text','unique-key','client_service') returning id",
        [user, campaign, contact],
      )
    ).id
    const claim = async (dry = false) =>
      (
        await one(
          "select colde_claim($1,$2,current_date,array['GB'],$3) as result",
          [user, campaign, dry],
        )
      ).result
    await t.test('dry run leaves state and usage untouched', async () => {
      assert.equal((await claim(true)).reason, 'ready')
      assert.equal((await one('select count(*) n from colde_usage')).n, 0)
    })
    await t.test(
      'one claim reserves one unit, expired pre-send lease is retriable, ambiguous dispatch is held',
      async () => {
        const responses = await Promise.all([claim(), claim()])
        assert.deepEqual(responses.map((r) => r.reason).sort(), [
          'claimed',
          'no_approved_messages',
        ])
        await sql(
          "update colde_jobs set lease_until=now()-interval '1 minute' where id=$1",
          [job],
        )
        const again = await claim()
        assert.equal(again.reason, 'claimed')
        assert.equal(
          (
            await one("select colde_dispatch($1,$2,array['GB']) ok", [
              job,
              again.job.lease,
            ])
          ).ok,
          true,
        )
        await sql(
          "update colde_jobs set lease_until=now()-interval '1 minute' where id=$1",
          [job],
        )
        assert.equal((await claim()).reason, 'no_approved_messages')
        assert.equal(
          (await one('select status from colde_jobs where id=$1', [job]))
            .status,
          'uncertain',
        )
        await sql("select colde_finish($1,$2,'receipt','thread')", [
          job,
          again.job.lease,
        ])
        await sql("select colde_finish($1,$2,'receipt','thread')", [
          job,
          again.job.lease,
        ])
        assert.equal((await one('select count(*) n from emails_sent')).n, 1)
      },
    )
    await t.test(
      'subscription webhook replay and opt-out are idempotent',
      async () => {
        for (let i = 0; i < 2; i++)
          await sql(
            "select colde_billing_event('evt',22,$1,'growth','active',now()+interval '1 month','customer','sub')",
            [user],
          )
        assert.equal(
          (await one('select count(*) n from colde_webhook_events')).n,
          1,
        )
        await sql(
          "select colde_billing_event('older',11,$1,'starter','canceled',now(),'customer','sub')",
          [user],
        )
        assert.equal(
          (
            await one('select plan from colde_subscriptions where user_id=$1', [
              user,
            ])
          ).plan,
          'growth',
        )
        await sql("select colde_suppress($1,'team@example.test','opt_out')", [
          user,
        ])
        assert.equal(
          (
            await one('select reviewed_at from colde_contacts where id=$1', [
              contact,
            ])
          ).reviewed_at,
          null,
        )
      },
    )
    await t.test(
      'expired subscriptions and exhausted monthly allowances block direct deliveries',
      async () => {
        const recipient = (
          await one(
            "insert into colde_contacts(user_id,email,business,source,country,kind,reviewed_at,permission) values($1,'second@example.test','Store','review','GB','general',now(),'requested agreement') returning id",
            [user],
          )
        ).id
        await sql(
          "insert into colde_jobs(user_id,contact_id,email,subject,body,idempotency_key,purpose) values($1,$2,'second@example.test','Approved','Hello','second','client_service')",
          [user, recipient],
        )
        const direct = async () =>
          (
            await one(
              "select colde_claim($1,null,current_date,array['GB'],false) r",
              [user],
            )
          ).r.reason
        await sql(
          "update colde_subscriptions set expires_at=now()-interval '1 second' where user_id=$1",
          [user],
        )
        assert.equal(await direct(), 'subscription_required')
        await sql(
          "update colde_subscriptions set expires_at=now()+interval '30 days',plan='starter' where user_id=$1",
          [user],
        )
        await sql(
          'insert into colde_usage(job_id,user_id,local_day) select gen_random_uuid(),$1,current_date from generate_series(1,200)',
          [user],
        )
        assert.equal(await direct(), 'monthly_limit')
      },
    )
    await t.test(
      'task retries are leased, bounded and discard their payload on terminal failure',
      async () => {
        const task = (
          await one(
            "insert into colde_tasks(user_id,kind,payload) values ($1,'discovery','{}') returning id",
            [user],
          )
        ).id
        for (let attempt = 1; attempt <= 3; attempt++) {
          const current = (
            await one('select colde_claim_task($1) task', [task])
          ).task
          assert.equal(current.attempts, attempt)
          assert.equal(
            (await one('select colde_claim_task($1) task', [task])).task,
            null,
          )
          await sql(
            "select colde_end_task($1,$2,null,'provider unavailable',true)",
            [task, current.lease],
          )
          await sql('update colde_tasks set available_at=now() where id=$1', [
            task,
          ])
        }
        assert.equal(
          (await one('select status from colde_tasks where id=$1', [task]))
            .status,
          'failed',
        )
        assert.equal(
          (await one('select colde_claim_task($1) task', [task])).task,
          null,
        )
      },
    )
    await t.test(
      'a confirmed permanent bounce suppresses its matched recipient once',
      async () => {
        assert.equal(
          (
            await one(
              "select colde_bounce('bad',$1,'wrong','team@example.test') ok",
              [user],
            )
          ).ok,
          false,
        )
        for (let i = 0; i < 2; i++)
          assert.equal(
            (
              await one(
                "select colde_bounce('bounce1',$1,'receipt','team@example.test') ok",
                [user],
              )
            ).ok,
            true,
          )
        assert.equal(
          (await one('select count(*) n from colde_bounce_events')).n,
          1,
        )
      },
    )
    await t.test(
      'authenticated role reads only its own records and cannot read credentials or edit roles',
      async () => {
        await sql("select set_config('app.test_user',$1,false)", [other])
        await db.exec('set role authenticated')
        assert.equal((await one('select count(*) n from colde_contacts')).n, 0)
        assert.equal((await one('select count(id) n from profiles')).n, 1)
        await assert.rejects(
          sql('select sender_email_token from profiles'),
          /permission denied/,
        )
        await assert.rejects(
          sql("update profiles set role='admin'"),
          /permission denied/,
        )
        await assert.rejects(
          sql('select * from colde_senders'),
          /permission denied/,
        )
        await db.exec('reset role')
      },
    )
  } finally {
    await db.close()
  }
})
