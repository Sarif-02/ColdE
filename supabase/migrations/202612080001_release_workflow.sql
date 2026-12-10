begin;

-- Operator-reviewed business-role candidates from a specific licensed release.
create table public.colde_overture_contacts (
  country text not null,
  city_key text not null,
  release text not null,
  id text not null,
  email text not null check (length(email) <= 254 and email ~ '^(info|hello|contact|office|reception|bookings|reservations|support|sales|team|enquiries|inquiries)@[a-z0-9.-]+[.][a-z]{2,}$'),
  dataset text not null check (length(dataset) between 1 and 100),
  license text not null check (license in ('CC0-1.0','CDLA-Permissive-2.0','Apache-2.0')),
  source_record text not null check (length(source_record) between 1 and 250),
  source_date timestamptz,
  primary key(country, city_key, release, id, email),
  foreign key(country, city_key, release, id) references public.colde_overture_places on delete cascade
);
alter table public.colde_overture_contacts enable row level security;
revoke all on public.colde_overture_contacts from public, anon, authenticated, service_role;
grant select on public.colde_overture_contacts to service_role;

create function public.colde_activate_region(p_country text, p_city text, p_release text)
returns void language plpgsql security definer set search_path='' as $$
declare city text := lower(trim(p_city));
begin
  perform pg_advisory_xact_lock(hashtextextended(p_country||'/'||city,0));
  if not exists(select from public.colde_overture_regions where country=p_country and city_key=city and release=p_release) then
    raise exception 'Regional release is not installed';
  end if;
  update public.colde_overture_regions set active=false where country=p_country and city_key=city and active and release<>p_release;
  update public.colde_overture_regions set active=true where country=p_country and city_key=city and release=p_release and not active;
end $$;
revoke all on function public.colde_activate_region(text,text,text) from public,anon,authenticated;
grant execute on function public.colde_activate_region(text,text,text) to service_role;

alter table public.colde_tasks add unique(user_id,id);
alter table public.colde_jobs add column draft_task_id uuid,
  add foreign key(user_id,draft_task_id) references public.colde_tasks(user_id,id) on delete set null (draft_task_id);
create index colde_jobs_draft on public.colde_jobs(user_id,draft_task_id) where draft_task_id is not null;
create function public.colde_workspace_pipeline(p_user uuid) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object(
   'website_review', (select count(*) from public.colde_businesses where user_id=p_user and classification->>'status' in ('unconfirmed','social_media_only','third_party_listing_only')),
   'drafts_awaiting_approval', (select count(*) from public.colde_tasks t where t.user_id=p_user and t.kind='draft' and t.status='completed' and t.result is not null and not exists(select from public.colde_jobs j where j.user_id=p_user and j.draft_task_id=t.id)),
   'approved', (select count(*) from public.colde_jobs where user_id=p_user),
   'accepted', (select count(*) from public.emails_sent where user_id=p_user and status='sent'),
   'replies', (select count(*) from public.emails_sent where user_id=p_user and replied),
   'owner_test', exists(select from public.colde_subscriptions s join public.colde_audit a on a.user_id=s.user_id and a.action='owner_test_starter_30d' and s.expires_at=a.happened_at+interval '30 days' where s.user_id=p_user and s.plan='starter' and s.status='active' and s.subscription_id is null and s.expires_at>now())
 )
$$;
revoke all on function public.colde_workspace_pipeline(uuid) from public,anon,authenticated;
grant execute on function public.colde_workspace_pipeline(uuid) to service_role;
-- Only an operator can record this short-lived, job-specific approval.
create function public.colde_claim_mailbox_test(p_job uuid) returns jsonb
language plpgsql set search_path='' as $$
declare owner_id uuid; result jsonb;
begin
  select j.user_id into owner_id from public.colde_jobs j
    join public.profiles p on p.id=j.user_id and p.role='admin'
    join public.colde_senders s on s.user_id=j.user_id and s.provider='gmail'
    join public.colde_contacts c on c.id=j.contact_id and c.user_id=j.user_id and c.email=j.email and c.country='ZZ'
    where j.id=p_job and j.status='pending' and j.campaign_id is null and j.parent_job is null
      and j.purpose='requested_information' and j.subject='ColdE production Gmail test'
      and exists(select from public.colde_audit a where a.user_id=j.user_id and a.record_id=j.id
        and a.action='mailbox_test_authorized' and a.happened_at>now()-interval '30 minutes');
  if not found then return jsonb_build_object('reason','test_unavailable'); end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
  if exists(select from public.colde_jobs where user_id=owner_id and campaign_id is null and id<>p_job
    and status in ('pending','leased','dispatching','uncertain')) then
    return jsonb_build_object('reason','other_direct_jobs_present');
  end if;
  result := public.colde_claim(owner_id,null,(now() at time zone 'UTC')::date,array['ZZ'],false);
  if result->>'reason'='claimed' and (result->'job'->>'id')::uuid is distinct from p_job then
    raise exception 'Mailbox test job mismatch';
  end if;
  return result;
end $$;
revoke all on function public.colde_claim_mailbox_test(uuid) from public,anon,authenticated;
grant execute on function public.colde_claim_mailbox_test(uuid) to service_role;
notify pgrst,'reload schema';
commit;
