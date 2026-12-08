-- Read-only checks for an existing ColdE database. Run against the staging clone first.
begin transaction read only;
select current_database() as database_name, current_setting('server_version') as server_version;

-- Every row here is a missing or incompatible dependency. Text and varchar are interchangeable below.
with required(relation,fields) as (values
 ('auth.users','id:uuid created_at:timestamptz'),
 ('public.profiles','id:uuid role:text daily_limit:int4 full_name:text agency_name:text sender_connected:bool sender_email:text sender_email_token:text sender_refresh_token:text sender_token_expires_at:timestamptz'),
 ('public.campaigns','id:uuid user_id:uuid name:text status:text daily_limit:int4 duration_start:date duration_end:date timezone:text send_time_start:time_or_text send_time_end:time_or_text send_monday:bool send_tuesday:bool send_wednesday:bool send_thursday:bool send_friday:bool send_saturday:bool send_sunday:bool emails_sent_today:int4 last_sent_date:date send_follow_up:bool follow_up_days:int4 created_at:timestamptz'),
 ('public.portfolio_links','id:uuid user_id:uuid url:text label:text ai_summary:text last_scanned:timestamptz created_at:timestamptz'),
 ('public.emails_sent','id:uuid user_id:uuid campaign_id:uuid recipient_email:text business_name:text country:text email_subject:text email_body:text status:text replied:bool sent_at:timestamptz'),
 ('public.daily_stats','id:uuid user_id:uuid date:date')
), dependencies as (
 select relation, split_part(f,':',1) col,split_part(f,':',2) expected
 from required cross join lateral regexp_split_to_table(fields,' ') f
)
select d.*,c.udt_name as actual_type
 from dependencies d left join information_schema.columns c
 on c.table_schema=split_part(d.relation,'.',1) and c.table_name=split_part(d.relation,'.',2) and c.column_name=d.col
 where c.udt_name is null or not (c.udt_name=d.expected or
    (d.expected='text' and c.udt_name='varchar') or
    (d.expected='time_or_text' and c.udt_name in ('time','text','varchar')))
 order by d.relation,d.col;
select name as missing_role from unnest(array['service_role','authenticated','anon']) name
 where not exists(select from pg_roles where rolname=name);
select p.relname, p.relrowsecurity from pg_class p join pg_namespace n on n.oid=p.relnamespace
 where n.nspname='public' and p.relkind='r' order by 1;
select tablename,policyname,permissive,roles,cmd,qual,with_check from pg_policies where schemaname='public' order by 1,2;
select event_object_schema,event_object_table,trigger_name,event_manipulation from information_schema.triggers
 where event_object_schema in ('public','auth') order by 1,2,3;
select conrelid::regclass as relation,conname,pg_get_constraintdef(oid) as definition from pg_constraint
 where connamespace='public'::regnamespace and contype in ('c','f','p','u') order by 1,2;
select extname from pg_extension order by extname;
-- Owner inspection. Effective privileges include those inherited from PUBLIC.
select c.relname, r.role_name, has_table_privilege(r.role_name,c.oid,'SELECT') as can_read,
 has_table_privilege(r.role_name,c.oid,'INSERT') as can_insert,
 has_table_privilege(r.role_name,c.oid,'UPDATE') as can_update,
 has_table_privilege(r.role_name,c.oid,'DELETE') as can_delete
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 cross join (values ('anon'),('authenticated'),('service_role')) r(role_name)
 where n.nspname='public' and c.relkind='r' and to_regrole(r.role_name) is not null order by 1,2;
select p.oid::regprocedure as routine, p.prosecdef as security_definer,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
 has_function_privilege('service_role',p.oid,'EXECUTE') as service_execute
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and left(p.proname,6)='colde_' order by 1;
select table_name,column_name,grantee,privilege_type from information_schema.column_privileges
 where table_schema='public' and grantee in ('anon','authenticated')
 and (table_name='portfolio_links' or (table_name='profiles' and column_name like 'sender%'))
 order by 1,2,3,4;
select to_regclass('cron.job') is not null as has_cron_catalog, to_regnamespace('pgmq') is not null as has_pgmq;
-- Extra required log fields would make final receipt recording fail.
select column_name as unsupported_required_email_field from information_schema.columns
 where table_schema='public' and table_name='emails_sent' and is_nullable='NO' and column_default is null
 and is_identity='NO' and column_name not in ('user_id','campaign_id','recipient_email','business_name','country','email_subject','email_body','status','replied','sent_at');
select count(*) as orphan_current_month_sends from public.emails_sent e left join auth.users u on u.id=e.user_id
 where e.status='sent' and e.sent_at>=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC' and u.id is null;
select (select count(*) from public.profiles) profiles,(select count(*) from public.campaigns) campaigns,
 (select count(*) from public.portfolio_links) portfolios,(select count(*) from public.emails_sent) email_log,
 (select count(*) from public.profiles where sender_connected) legacy_sender_flags;
commit;
