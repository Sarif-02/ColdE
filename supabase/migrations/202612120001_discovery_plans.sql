begin;
-- Persist configuration independently of short-lived task payloads.
create table public.colde_discovery_plans (
 user_id uuid not null, campaign_id uuid primary key,
 foreign key(user_id,campaign_id) references public.campaigns(user_id,id) on delete cascade,
 country text not null, city text not null, category text not null,
 website_filter text not null,
 frequency text not null check (frequency in ('once','weekly','monthly','off')),
 language text not null default 'English', sender_country text,
 portfolio_ids uuid[], next_run timestamptz default now(), last_run timestamptz,
 task_id uuid, matched integer, state text not null default 'pending',
 last_error text
);
create index colde_discovery_due on public.colde_discovery_plans(next_run) where task_id is null;
create table public.colde_region_requests (
 user_id uuid references auth.users on delete cascade,
 country text not null, city_key text not null, requested_at timestamptz default now(),
 primary key(user_id,country,city_key)
);
alter table public.colde_discovery_plans enable row level security;
alter table public.colde_region_requests enable row level security;
revoke all on public.colde_discovery_plans,public.colde_region_requests from public,anon,authenticated;
grant select,insert,update,delete on public.colde_discovery_plans,public.colde_region_requests to service_role;

alter table public.colde_contacts add column verification jsonb;
alter table public.colde_jobs add column reply_attempt_at timestamptz;
alter table public.colde_overture_contacts drop constraint colde_overture_contacts_email_check,
 add constraint colde_overture_contacts_email_check check(length(email) <= 254 and email ~ '^(info|hello|contact|office|reception|bookings|reservations|support|sales|team|enquiries|inquiries|booking|reservation|events|catering|restaurant|dining|general|enquiry|inquiry|customer[.]?service|service|kontakt|bonjour|accueil|resa|reservierung|hallo|enquire|contactus|mail)@[a-z0-9.-]+[.][a-z]{2,}$');
alter table public.colde_overture_regions add column field_counts jsonb;

create or replace function public.colde_source_website_status(urls jsonb) returns text
language sql immutable parallel safe set search_path='' as $$
 with hosts as (
 select u, rtrim(lower(substring(u from '^https?://([^/@:?#]+)(?::[0-9]+)?(?:[/?#]|$)')),'.') host from jsonb_array_elements_text(urls) u
 ), types as (
 select case when host='sites.google.com' and u ~ '^https?://sites[.]google[.]com/(site|view)/[^/?#]+' then 'website'
 when host ~ '^(www[.])?(carrd[.]co|webflow[.]io|squarespace[.]com|wixsite[.]com|wordpress[.]com|square[.]site|weebly[.]com|myshopify[.]com)$' then 'unknown'
 when host ~ '(^|[.])(facebook[.]com|instagram[.]com|linkedin[.]com|tiktok[.]com|x[.]com|twitter[.]com|youtube[.]com|threads[.]net|threads[.]com|pinterest[.]com|fb[.]com|fb[.]me)$' then 'social'
 when host ~ '(^|[.])(swiggy[.]com|zomato[.]com|justdial[.]com|yelp[.]com|tripadvisor[.]com|booking[.]com|linktr[.]ee|google[.]com|maps[.]app[.]goo[.]gl|yelp[.]co[.]uk|tripadvisor[.]co[.]uk|tripadvisor[.]ca|tripadvisor[.]com[.]au|opentable[.]com|opentable[.]co[.]uk|doordash[.]com|ubereats[.]com|deliveroo[.]co[.]uk|just-eat[.]co[.]uk|thefork[.]com|fresha[.]com|booksy[.]com|yellowpages[.]com|yell[.]com)$' then 'listing'
 when host ~ '(^|[.])(bit[.]ly|tinyurl[.]com|t[.]co|goo[.]gl|ow[.]ly|buff[.]ly|lnkd[.]in)$' then 'unknown' else 'website' end as kind
 from hosts where host like '%.%' and host not like '%.local' and host !~ '^[0-9.]+$'
 )
 select case when bool_or(kind='website') then 'independent_website'
 when bool_or(kind='unknown') or (bool_or(kind='social') and bool_or(kind='listing')) then 'unconfirmed'
 when bool_or(kind='listing') then 'third_party_listing_only'
 when bool_or(kind='social') then 'social_media_only' else 'unconfirmed' end from types
$$;
update public.colde_overture_places set websites=websites
where website_status is distinct from public.colde_source_website_status(websites);

-- Count source fields only when they belong to this exact imported file.
create function public.colde_set_region_fields(p_digest text,p_places integer,p_email integer,p_role integer)
returns void language plpgsql security definer set search_path='' as $$
begin
 update public.colde_overture_regions set field_counts=jsonb_build_object('email_field',p_email,'role_field',p_role)
 where digest=p_digest and row_count=p_places and p_email between 0 and p_places and p_role between 0 and p_email;
 if not found then raise exception 'Region or field totals do not match'; end if;
end $$;
revoke all on function public.colde_set_region_fields(text,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.colde_set_region_fields(text,integer,integer,integer) to service_role;

-- Operator measurements from the 12 pinned extracts. No addresses or identifiers of individuals.
update public.colde_overture_regions r set field_counts=jsonb_build_object('email_field',m.email_field,'role_field',m.role_field)
from (values
 ('96b0155d0d0eca669223d927ca76915e22a2f993d8b4958b384ddaaec556fe76',306,119,52),
 ('55eb83233f24d8bc189732adb1d7b6b39b7857fb5d90d7cca80b533817e5bfdd',984,367,151),
 ('24d9802e600fa9540702ccf11f0e4fbde4ddd8e82f87cca127bb8b31de352668',453,150,58),
 ('c337da32916505184d6ac172f6b29f0726377731412ec2f59d1b9dca085c1fe9',265,103,51),
 ('810284e0a60e0e5e8ff26222d8918d29aff8263e1284a75be9ae0328d465d9ca',670,164,51),
 ('ade76ab9857c58b0d36505bee978df9b9727414c6b6e93b4adce30b2205e3db0',296,82,29),
 ('0056b088a74ba7a0fcc9f44a8fadd2d1725fca169da4b51daffe20405a5b41bd',773,203,94),
 ('2d72265e2d72b53d8663af0e9374703b87c198f6442ce43d769f22eafccafa02',157,61,10),
 ('902abacab06fa2e6d7cf3cd9c16f5dcd96aeecff3e94ee5f319e938e6f602217',413,237,71),
 ('840365b3720c114cf151365293085fc14448eb0964413b647f6cbf254637e06b',1114,448,117),
 ('adbf2f965d3dfcc245fb25af7e8028c02bb22f10a931ea6fbdde112a3042f04e',767,242,94),
 ('d58138f10e84358c817352abba148dcabd8a38c33b2cf84fd2c6a230ffc256b2',366,215,75)
) m(digest,places,email_field,role_field)
where r.digest=m.digest and r.row_count=m.places;
create function public.colde_region_coverage() returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(s) order by country,city_key),'[]') from (
 select r.country,r.city_key,r.bbox,r.imported_at,r.release,r.row_count,r.field_counts,
  (select jsonb_object_agg(website_status,n) from (
    select p.website_status,count(*) n from public.colde_overture_places p
    where (p.country,p.city_key,p.release)=(r.country,r.city_key,r.release) group by website_status
  ) g) classifications,
  (select count(distinct k.email) from public.colde_overture_contacts k
    where (k.country,k.city_key,k.release)=(r.country,r.city_key,r.release)) mailboxes
 from public.colde_overture_regions r where r.active
 ) s
$$;

create function public.colde_pending_regions() returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('requests', coalesce((select jsonb_agg(to_jsonb(q)) from (
 select country,city_key,count(*) requests from public.colde_region_requests q
 where not exists(select from public.colde_overture_regions r where r.country=q.country and r.city_key=q.city_key and r.active)
 group by country,city_key order by min(requested_at) limit 1000) q),'[]'),
 'installed',public.colde_region_coverage())
$$;
revoke all on function public.colde_pending_regions() from public,anon,authenticated;
grant execute on function public.colde_pending_regions() to service_role;

create function public.colde_queue_discovery(p_campaign uuid default null)
returns uuid language plpgsql set search_path='' as $$
declare plan public.colde_discovery_plans%rowtype; queued uuid;
begin
 select d.* into plan from public.colde_discovery_plans d
 join public.campaigns c on c.id=d.campaign_id and c.user_id=d.user_id
 where (p_campaign is null or d.campaign_id=p_campaign) and d.frequency<>'off'
 and c.status='active' and d.task_id is null and d.next_run<=now()
 order by d.next_run limit 1 for update of d skip locked;
 if not found then return null; end if;
 if not exists(select from public.colde_overture_regions where active and country=plan.country and city_key=lower(plan.city)) then
   insert into public.colde_region_requests(user_id,country,city_key)
   values(plan.user_id,plan.country,lower(plan.city)) on conflict do nothing;
   update public.colde_discovery_plans set state='waiting_for_region',next_run=now()+interval '1 hour'
   where campaign_id=plan.campaign_id;
   return null;
 end if;
 insert into public.colde_tasks(user_id,campaign_id,kind,payload)
 values(plan.user_id,plan.campaign_id,'discovery','{}') returning id into queued;
 update public.colde_discovery_plans set task_id=queued,state='queued',last_error=null,matched=null
 where campaign_id=plan.campaign_id;
 return queued;
end $$;

-- One leased page per task. Lock the plan before saving so edits invalidate stale jobs.
create function public.colde_run_discovery(p_id uuid,p_lease uuid)
returns jsonb language plpgsql set search_path='' as $$
declare t public.colde_tasks%rowtype; d public.colde_discovery_plans%rowtype;
 rel text; page jsonb; batch jsonb; following uuid;
begin
 select * into t from public.colde_tasks where id=p_id and kind='discovery' and status='running'
   and lease=p_lease and lease_until>now() for update;
 if not found then raise exception 'Discovery lease expired'; end if;
 select * into d from public.colde_discovery_plans where user_id=t.user_id and campaign_id=t.campaign_id and task_id=t.id for update;
 if not found then return '{"skipped":true}'; end if;
 if d.frequency='off' or not exists(select from public.campaigns where id=d.campaign_id and user_id=t.user_id and status='active') then
   update public.colde_discovery_plans set state='paused',task_id=null where campaign_id=t.campaign_id;
   return '{"skipped":true}';
 end if;
 -- Coordinate with import and rollback without granting the worker UPDATE on the catalogue.
 perform pg_advisory_xact_lock_shared(hashtextextended(d.country||'/'||lower(d.city),0));
 select release into rel from public.colde_overture_regions where active and country=d.country and city_key=lower(d.city);
 if rel is null or (t.payload->>'release' is not null and rel<>t.payload->>'release') then
   update public.colde_discovery_plans set task_id=null,next_run=now(),state='pending' where campaign_id=t.campaign_id;
   return '{"skipped":true}';
 end if;
 page:=public.colde_opportunity_page(d.user_id,d.country,lower(d.city),rel,d.category,d.website_filter,coalesce(t.payload->>'after',''));
 select jsonb_agg(jsonb_build_object('source_id',r->>'id','name',r->>'name','country',d.country,'city',d.city,'category',d.category,
   'classification',jsonb_build_object('status',public.colde_source_website_status(r->'websites'),'sources',r->'sources',
    'evidence',coalesce((select jsonb_agg(jsonb_build_object('url',u)) from jsonb_array_elements_text(r->'websites') u),'[]'),
    'attribution','Overture Maps','release',rel,'assessed_at',now(),'review_status','needs_review',
    'confidence',case when jsonb_array_length(r->'websites')>0 then 'provider_reported' else 'unknown' end)))
 into batch from jsonb_array_elements(page->'rows') with ordinality as result(r,n) where n<=50;
 if batch is not null then perform public.colde_save_opportunities(d.user_id,d.campaign_id,batch); end if;
 if jsonb_array_length(page->'rows')>50 then
   insert into public.colde_tasks(user_id,campaign_id,kind,payload)
   values(d.user_id,d.campaign_id,'discovery',jsonb_build_object('after',page->'rows'->49->>'id','release',rel))
   returning id into following;
 end if;
 update public.colde_discovery_plans set task_id=following,matched=(page->>'total')::integer,
  state=case when following is not null then 'processing' else 'completed' end,
  last_run=now(),next_run=case d.frequency when 'weekly' then now()+interval '7 days'
    when 'monthly' then now()+interval '1 month' end
 where campaign_id=d.campaign_id;
 return jsonb_build_object('matched',page->'total','continued',following is not null);
end $$;

create function public.colde_failed_discovery() returns trigger language plpgsql set search_path='' as $$
begin
 update public.colde_discovery_plans set task_id=null,state='failed',last_error=new.reason,next_run=null
 where campaign_id=new.campaign_id and task_id=new.id;
 return new;
end $$;
create trigger colde_failed_plan after update of status on public.colde_tasks
 for each row when (new.kind='discovery' and new.status='failed') execute function public.colde_failed_discovery();
revoke all on function public.colde_failed_discovery(),public.colde_region_coverage(),public.colde_queue_discovery(uuid),public.colde_run_discovery(uuid,uuid) from public,anon,authenticated;
grant execute on function public.colde_region_coverage(),public.colde_queue_discovery(uuid),public.colde_run_discovery(uuid,uuid) to service_role;
notify pgrst,'reload schema';
commit;
