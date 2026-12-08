import test from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'

test('upgrade a populated legacy contract without replacing users, campaigns, portfolio, sender or history', async () => {
  const db = new PGlite()
  const sqlFile = async (path) =>
    db.exec(await readFile(new URL(path, import.meta.url), 'utf8'))
  const id = '10000000-2222-4000-8000-000000000001'
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create table auth.users(id uuid primary key,email text,created_at timestamptz default now(),raw_user_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql as $$select null::uuid$$;`)
    await sqlFile('../supabase/bootstrap/fresh.sql')
    await db.query('insert into auth.users(id) values($1)', [id])
    await db.exec(`alter table public.portfolio_links drop column description;
      alter table public.profiles drop column email;
      alter table public.campaigns alter column send_time_start type text,alter column send_time_end type text;`)
    await db.query(
      "update profiles set sender_connected=true,sender_refresh_token='synthetic-legacy-credential' where id=$1",
      [id],
    )
    await db.query(
      "insert into campaigns(user_id,name,status,daily_limit) values($1,'Existing','active',10)",
      [id],
    )
    await db.query(
      "insert into portfolio_links(user_id,url,ai_summary) values($1,'https://legacy.example.test','Existing summary')",
      [id],
    )
    await db.query(
      "insert into emails_sent(user_id,recipient_email,status) values($1,'customer@example.test','sent')",
      [id],
    )
    await sqlFile('../supabase/preflight.sql')
    const tables = ['profiles', 'campaigns', 'portfolio_links', 'emails_sent']
    const ids = () =>
      Promise.all(
        tables.map(
          async (t) =>
            (await db.query('select id from ' + t + ' order by id')).rows,
        ),
      )
    const before = await ids()
    for (const file of (
      await readdir(new URL('../supabase/migrations/', import.meta.url))
    ).sort())
      await sqlFile('../supabase/migrations/' + file)
    assert.deepEqual(await ids(), before)
    assert.equal(
      (await db.query('select ai_summary from portfolio_links')).rows[0]
        .ai_summary,
      'Existing summary',
    )
    assert.equal(
      (await db.query('select sender_refresh_token from profiles')).rows[0]
        .sender_refresh_token,
      'synthetic-legacy-credential',
    )
    assert.equal(
      (await db.query('select count(*)::int n from colde_usage')).rows[0].n,
      1,
    )
    assert.equal(
      (await db.query('select count(*)::int n from colde_jobs')).rows[0].n,
      0,
    )
    assert.equal(
      (
        await db.query(
          "select has_column_privilege('authenticated','profiles','sender_refresh_token','select') allowed",
        )
      ).rows[0].allowed,
      false,
    )
  } finally {
    await db.close()
  }
})
