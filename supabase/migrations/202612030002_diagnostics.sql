begin;
alter table public.colde_businesses add unique(user_id,id);
alter table public.colde_contacts add column business_id uuid,
  add foreign key(user_id,business_id) references public.colde_businesses(user_id,id);
create index colde_contacts_business on public.colde_contacts(user_id,business_id);
create table public.colde_worker_health (
  worker text primary key check(worker in ('scheduler','tasks')), ran_at timestamptz not null,
  processed integer not null
);
alter table public.colde_worker_health enable row level security;
revoke all on public.colde_worker_health from public, anon, authenticated;
grant select,insert,update on public.colde_worker_health to service_role;

create function public.colde_diagnostics(p_user uuid,p_markets text[]) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object(
   'businesses',(select count(*) from public.colde_businesses where user_id=p_user),
   'reviewed_no_website',(select count(*) from public.colde_businesses where user_id=p_user and classification->>'status'='no_website_found'),
   'contacts',(select count(*) from public.colde_contacts where user_id=p_user),
   'eligible',(select count(*) from public.colde_contacts c where c.user_id=p_user and c.country=any(p_markets)
     and c.reviewed_at>now()-interval '180 days' and length(c.permission)>0
     and not exists(select from public.colde_suppressions s where s.user_id=c.user_id and s.email=c.email)),
   'suppressed',(select count(*) from public.colde_suppressions where user_id=p_user),
   'last_sent',(select max(e.sent_at) from public.colde_jobs j join public.emails_sent e on e.id=j.email_log_id where j.user_id=p_user and j.status='sent'),
   'workers',(select coalesce(jsonb_object_agg(worker,ran_at),'{}') from public.colde_worker_health),
   'by_campaign',(select coalesce(jsonb_object_agg(campaign_id,counts),'{}') from
      (select campaign_id,jsonb_object_agg(status,n) counts from
        (select campaign_id,status,count(*) n from public.colde_jobs where user_id=p_user and campaign_id is not null group by campaign_id,status) states
       group by campaign_id) campaigns),
   'reasons',(select coalesce(jsonb_object_agg(reason,n),'{}') from
      (select reason,count(*) n from public.colde_jobs where user_id=p_user and reason is not null group by reason) reasons)
 )
$$;
revoke all on function public.colde_diagnostics(uuid,text[]) from public,anon,authenticated;
grant execute on function public.colde_diagnostics(uuid,text[]) to service_role;
-- A definite provider refusal did not consume an accepted delivery.
create function public.colde_rejected(p_job uuid,p_lease uuid,p_reason text) returns void language plpgsql set search_path='' as $$
begin
 update public.colde_jobs set status='failed',reason=p_reason where id=p_job and lease=p_lease and status='dispatching';
 if found then delete from public.colde_usage where job_id=p_job; end if;
end $$;
revoke all on function public.colde_rejected(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.colde_rejected(uuid,uuid,text) to service_role;
notify pgrst,'reload schema';
commit;
