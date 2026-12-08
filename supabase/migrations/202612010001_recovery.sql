-- Apply to a disposable copy of the existing ColdE schema first.
begin;
create table public.colde_plans(
  id text primary key, price integer not null, emails integer not null, campaigns integer
);
insert into public.colde_plans values ('starter',29,200,1),('growth',59,500,3),('pro',99,1500,null);
create table public.colde_subscriptions(
  user_id uuid primary key references auth.users on delete cascade,
  plan text not null references public.colde_plans,
  status text not null, expires_at timestamptz not null,
  customer_id text unique, subscription_id text unique, event_at bigint not null default 0
);
create table public.colde_contacts(
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  email text not null, business text not null, source text not null, country text not null,
  kind text not null check(kind in ('general','individual','unknown')), reviewed_at timestamptz, permission text,
  refreshed_at timestamptz not null default now(), unique(user_id,email), unique(user_id,id)
);
create table public.colde_suppressions(
  user_id uuid not null references auth.users on delete cascade, email text not null, reason text not null,
  created_at timestamptz not null default now(), primary key(user_id,email)
);
create table public.colde_senders(
  user_id uuid primary key references auth.users on delete cascade, email text not null,
  ciphertext text not null, provider text not null, updated_at timestamptz not null default now()
);
create table public.colde_jobs(
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete cascade, contact_id uuid not null,
  email text not null, subject text not null, body text not null, approved_at timestamptz not null default now(),
  status text not null default 'pending' check(status in ('pending','leased','dispatching','uncertain','failed','sent','blocked')),
  attempts integer not null default 0, available_at timestamptz not null default now(),
  lease uuid, lease_until timestamptz, reserved_at timestamptz, local_day date, reason text,
  purpose text check(purpose in ('requested_information','client_service')),
  parent_job uuid references public.colde_jobs(id) on delete cascade, email_log_id uuid, replied boolean not null default false, sync_at timestamptz,
  message_id text, thread_id text, idempotency_key text not null, unique(user_id,idempotency_key),
  foreign key(user_id,contact_id) references public.colde_contacts(user_id,id) on delete cascade
);
create unique index colde_campaign_contact on public.colde_jobs(campaign_id, contact_id) where campaign_id is not null and parent_job is null;
create index colde_jobs_pending on public.colde_jobs(status,available_at,approved_at);
create table public.colde_usage(
  job_id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  campaign_id uuid, local_day date not null, reserved_at timestamptz not null default now()
);
create index colde_usage_lookup on public.colde_usage(user_id,reserved_at);
create table public.campaign_runs(
  id bigint generated always as identity primary key, user_id uuid not null references auth.users on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete cascade, ran_at timestamptz not null default now(),
  reason text not null, processed integer not null default 0
);
create index colde_runs_recent on public.campaign_runs(campaign_id,ran_at desc);
create table public.colde_businesses(
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  provider text not null, source_id text not null, name text not null, country text not null, city text not null,
  category text not null, classification jsonb not null, observed_at timestamptz not null default now(),
  unique(user_id,provider,source_id)
);
create table public.colde_webhook_events(id text primary key, processed_at timestamptz not null default now());
create table public.colde_rate_buckets(bucket text primary key, since_at timestamptz not null, hits integer not null);
create function public.colde_rate(p_bucket text,p_seconds integer,p_max integer) returns boolean
language sql set search_path='' as $$
  insert into public.colde_rate_buckets as b values(p_bucket,now(),1)
  on conflict(bucket) do update set hits=case when b.since_at <= now()-make_interval(secs=>p_seconds) then 1 else least(b.hits+1,p_max+1) end,
  since_at=case when b.since_at <= now()-make_interval(secs=>p_seconds) then now() else b.since_at end returning hits<=p_max;
$$;

-- The browser receives only owner-scoped read access to recovery data.
do $$ declare t text; begin
  foreach t in array array['colde_plans','colde_subscriptions','colde_contacts','colde_suppressions','colde_senders','colde_jobs','colde_usage','campaign_runs','colde_businesses','colde_webhook_events','colde_rate_buckets'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant all on public.%I to service_role',t);
    if t in ('colde_subscriptions','colde_contacts','colde_jobs','colde_usage','campaign_runs','colde_businesses') then
      execute format('grant select on public.%I to authenticated',t);
      execute format('create policy colde_owner on public.%I for select to authenticated using(user_id=auth.uid())',t);
    end if;
  end loop;
end $$;
grant usage,select on sequence public.campaign_runs_id_seq to service_role;
create function public.colde_trial(p_user uuid) returns void language sql security definer set search_path='' as $$
  insert into public.colde_subscriptions(user_id,plan,status,expires_at)
  select id,'starter','trialing',created_at+interval '14 days' from auth.users where id=p_user
  on conflict(user_id) do nothing;
$$;
create function public.colde_campaign_limit() returns trigger language plpgsql security definer set search_path='' as $$
declare cap integer; begin
  if tg_op='UPDATE' then
    if new.user_id<>old.user_id then raise exception 'Campaign owner is immutable'; end if;
    if new.status=old.status then return new; end if;
  end if;
  if new.status<>'active' then return new; end if;
  perform public.colde_trial(new.user_id);
  select p.campaigns into cap from public.colde_subscriptions s join public.colde_plans p on p.id=s.plan
    where s.user_id=new.user_id and s.status in ('trialing','active') and s.expires_at>now() for update of s;
  if not found then raise exception 'An active subscription is required'; end if;
  if cap is not null and (select count(*) from public.campaigns where user_id=new.user_id and status='active' and id<>new.id)>=cap then
    raise exception 'Active campaign allowance reached'; end if;
  return new;
end $$;
create trigger colde_campaign_limit before insert or update of user_id,status on public.campaigns for each row execute function public.colde_campaign_limit();

create function public.colde_claim(p_user uuid,p_campaign uuid,p_local_day date,p_markets text[],p_dry boolean default false)
returns jsonb language plpgsql set search_path='' as $$
declare j public.colde_jobs%rowtype; cap integer; active_cap integer; account_daily integer; day_cap integer; why text; begin
  if not p_dry then
    perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
    update public.colde_jobs set status='uncertain',reason='dispatch_interrupted' where user_id=p_user and campaign_id is not distinct from p_campaign and status='dispatching' and lease_until<=now();
    delete from public.colde_usage u using public.colde_jobs expired where expired.id=u.job_id and expired.user_id=p_user and expired.campaign_id is not distinct from p_campaign and expired.status='leased' and expired.lease_until<=now();
    update public.colde_jobs set status=case when attempts>=3 then 'failed' else 'pending' end,reason='lease_expired' where user_id=p_user and campaign_id is not distinct from p_campaign and status='leased' and lease_until<=now();
  end if;
  select * into j from public.colde_jobs where user_id=p_user and campaign_id is not distinct from p_campaign
    and status='pending' and available_at<=now() order by approved_at,id limit 1 for update skip locked;
  if not found then return jsonb_build_object('reason','no_approved_messages'); end if;
  if j.purpose is null then why:='purpose_missing';
  elsif not exists(select 1 from public.colde_senders where user_id=p_user) then why:='sender_disconnected';
  elsif not exists(select 1 from public.profiles where id=p_user and coalesce(role,'user')<>'suspended') then why:='account_ineligible';
  elsif not exists(select 1 from public.colde_contacts c where c.id=j.contact_id and c.user_id=j.user_id and c.email=j.email and c.reviewed_at>now()-interval '180 days' and length(c.permission)>0 and c.country=any(p_markets)) then why:='contact_or_country_ineligible';
  elsif exists(select 1 from public.colde_suppressions where user_id=p_user and email=j.email) then why:='recipient_suppressed';
  end if;
  if j.parent_job is not null and not exists(select 1 from public.colde_jobs original join public.emails_sent e on e.id=original.email_log_id where original.id=j.parent_job and original.user_id=j.user_id and original.status='sent' and not original.replied and not e.replied) then why:='recipient_replied';end if;
  if why is null then
    select p.emails,p.campaigns into cap,active_cap from public.colde_subscriptions s join public.colde_plans p on p.id=s.plan
      where s.user_id=p_user and s.status in ('active','trialing') and s.expires_at>now() for update of s;
    if not found then why:='subscription_required';
    elsif p_campaign is not null and active_cap is not null and p_campaign not in (select id from public.campaigns where user_id=p_user and status='active' order by created_at,id limit active_cap) then why:='active_campaign_limit';
    elsif (select count(*) from public.colde_usage where user_id=p_user and reserved_at >= date_trunc('month',now() at time zone 'UTC') at time zone 'UTC')>=cap then why:='monthly_limit';
    end if;
  end if;
  if why is null then
    select daily_limit into account_daily from public.profiles where id=p_user;
    if account_daily is not null and (select count(*) from public.colde_usage where user_id=p_user and reserved_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=account_daily then why:='account_daily_limit';end if;
  end if;
  if why is null and p_campaign is not null then
    select daily_limit into day_cap from public.campaigns where id=p_campaign and user_id=p_user and status='active' for update;
    if not found then why:='campaign_inactive';
    elsif j.parent_job is null and exists(select 1 from public.emails_sent where user_id=p_user and campaign_id=p_campaign and lower(recipient_email)=j.email and status='sent') then why:='previously_contacted';
    elsif (select count(*) from public.colde_usage where user_id=p_user and campaign_id=p_campaign and local_day=p_local_day)>=day_cap then why:='daily_limit'; end if;
  end if;
  if why is not null then
    if not p_dry and why in ('purpose_missing','recipient_suppressed','contact_or_country_ineligible','recipient_replied','previously_contacted') then update public.colde_jobs set status='blocked',reason=why where id=j.id; end if;
    return jsonb_build_object('reason',why);
  end if;
  if p_dry then return jsonb_build_object('reason','ready'); end if;
  update public.colde_jobs set status='leased',lease=gen_random_uuid(),lease_until=now()+interval '2 minutes',attempts=attempts+1,local_day=p_local_day
    where id=j.id returning * into j;
  insert into public.colde_usage(job_id,user_id,campaign_id,local_day) values(j.id,p_user,p_campaign,p_local_day);
  return jsonb_build_object('reason','claimed','job',to_jsonb(j));
end $$;
create function public.colde_release(p_job uuid,p_lease uuid,p_reason text) returns void language plpgsql set search_path='' as $$
begin
  update public.colde_jobs set status=case when attempts>=3 then 'failed' else 'pending' end, reason=p_reason,
    available_at=now()+interval '5 minutes',lease=null where id=p_job and lease=p_lease and status='leased';
  if found then delete from public.colde_usage where job_id=p_job; end if;
end $$;
create function public.colde_dispatch(p_job uuid,p_lease uuid,p_markets text[]) returns boolean language plpgsql set search_path='' as $$
declare j public.colde_jobs%rowtype; begin
 select * into j from public.colde_jobs where id=p_job and lease=p_lease and status='leased' and lease_until>now() for update;
 if not found then return false; end if;
 if not exists(select 1 from public.colde_contacts where user_id=j.user_id and id=j.contact_id and email=j.email and reviewed_at>now()-interval '180 days' and length(permission)>0 and country=any(p_markets))
 or exists(select 1 from public.colde_suppressions where user_id=j.user_id and email=j.email)
 or (j.parent_job is not null and not exists(select 1 from public.colde_jobs original join public.emails_sent e on e.id=original.email_log_id where original.id=j.parent_job and original.user_id=j.user_id and not original.replied and not e.replied))
 or not exists(select 1 from public.colde_senders where user_id=j.user_id)
 or not exists(select 1 from public.profiles where id=j.user_id and role is distinct from 'suspended')
 or not exists(select 1 from public.colde_subscriptions where user_id=j.user_id and status in ('trialing','active') and expires_at>now())
 or (j.campaign_id is not null and not exists(select 1 from public.campaigns where id=j.campaign_id and user_id=j.user_id and status='active'))
 then
   update public.colde_jobs set status='blocked',reason='eligibility_changed' where id=j.id;
   delete from public.colde_usage where job_id=j.id;
   return false;
 end if;
 update public.colde_jobs set status='dispatching' where id=j.id;
 return true;
end $$;
create function public.colde_finish(p_job uuid,p_lease uuid,p_message text,p_thread text) returns void language plpgsql set search_path='' as $$
declare j public.colde_jobs%rowtype; c public.colde_contacts%rowtype; log_id uuid; begin
 update public.colde_jobs set status='sent',message_id=p_message,thread_id=p_thread where id=p_job and lease=p_lease and status in ('dispatching','uncertain') returning * into j;
 if not found then return; end if;
 select * into strict c from public.colde_contacts where id=j.contact_id;
 insert into public.emails_sent(user_id,campaign_id,recipient_email,business_name,country,email_subject,email_body,status,replied,sent_at)
 values(j.user_id,j.campaign_id,j.email,c.business,c.country,j.subject,j.body,'sent',false,now()) returning id into log_id;
 update public.colde_jobs set email_log_id=log_id where id=j.id;
 if j.campaign_id is not null then update public.campaigns set
 emails_sent_today=case when last_sent_date=j.local_day then coalesce(emails_sent_today,0)+1 else 1 end,last_sent_date=j.local_day where id=j.campaign_id; end if;
end $$;
do $$ declare f regprocedure; begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in ('colde_trial','colde_rate','colde_claim','colde_release','colde_dispatch','colde_finish','colde_campaign_limit') loop
 execute format('revoke all on function %s from public,anon,authenticated',f);
 execute format('grant execute on function %s to service_role',f);
 end loop;
end $$;
commit;
