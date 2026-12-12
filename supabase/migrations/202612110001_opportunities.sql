begin;
-- Some early installations predate the campaign wizard.
alter table public.campaigns
  add column if not exists niche text,
  add column if not exists city text,
  add column if not exists country text,
  add unique(user_id,id);
create table public.colde_campaign_businesses (
  user_id uuid not null, campaign_id uuid not null, business_id uuid not null,
  primary key(user_id,campaign_id,business_id),
  foreign key(user_id,campaign_id) references public.campaigns(user_id,id) on delete cascade,
  foreign key(user_id,business_id) references public.colde_businesses(user_id,id) on delete cascade
);
alter table public.colde_campaign_businesses enable row level security;
revoke all on public.colde_campaign_businesses from public,anon,authenticated;
grant select,insert,delete on public.colde_campaign_businesses to service_role;
alter table public.colde_businesses add column website_review jsonb;
alter table public.colde_tasks add column campaign_id uuid,
 add foreign key(user_id,campaign_id) references public.campaigns(user_id,id) on delete cascade;
create index colde_campaign_tasks on public.colde_tasks(user_id,campaign_id) where campaign_id is not null;

-- The importer stores normalized http(s) URLs. Match full hosts or subdomains only.
create function public.colde_source_website_status(urls jsonb) returns text
language sql immutable parallel safe set search_path='' as $$
 with hosts as (
 select u, lower(substring(u from '^https?://([^/@:?#]+)(?::[0-9]+)?(?:[/?#]|$)')) host from jsonb_array_elements_text(urls) u
 ), types as (
 select case when host='sites.google.com' and u ~ '^https?://sites[.]google[.]com/(site|view)/[^/?#]+' then 'website'
 when host ~ '^(www[.])?(wixsite[.]com|wordpress[.]com|square[.]site|weebly[.]com|myshopify[.]com)$' then 'unknown'
 when host ~ '(^|[.])(facebook[.]com|instagram[.]com|linkedin[.]com|tiktok[.]com|x[.]com|twitter[.]com|youtube[.]com|threads[.]net|threads[.]com|pinterest[.]com|fb[.]com|fb[.]me)$' then 'social'
 when host ~ '(^|[.])(yelp[.]com|tripadvisor[.]com|booking[.]com|linktr[.]ee|google[.]com|maps[.]app[.]goo[.]gl|yelp[.]co[.]uk|tripadvisor[.]co[.]uk|tripadvisor[.]ca|tripadvisor[.]com[.]au|opentable[.]com|opentable[.]co[.]uk|doordash[.]com|ubereats[.]com|deliveroo[.]co[.]uk|just-eat[.]co[.]uk|thefork[.]com|fresha[.]com|booksy[.]com|yellowpages[.]com|yell[.]com)$' then 'listing'
 when host ~ '(^|[.])(bit[.]ly|tinyurl[.]com|t[.]co|goo[.]gl|ow[.]ly|buff[.]ly|lnkd[.]in)$' then 'unknown' else 'website' end as kind
 from hosts where host like '%.%' and host not like '%.local' and host !~ '^[0-9.]+$'
 )
 select case when bool_or(kind='website') then 'independent_website'
 when bool_or(kind='unknown') or (bool_or(kind='social') and bool_or(kind='listing')) then 'unconfirmed'
 when bool_or(kind='listing') then 'third_party_listing_only'
 when bool_or(kind='social') then 'social_media_only' else 'unconfirmed' end from types
$$;
alter table public.colde_overture_places add column website_status text generated always as (public.colde_source_website_status(websites)) stored;
create index colde_places_website_search on public.colde_overture_places(country,city_key,release,category,website_status,id);
create function public.colde_opportunity_page(p_user uuid,p_country text,p_city text,p_release text,p_category text,p_filter text,p_after text)
returns jsonb language sql stable set search_path='' as $$
 with classified as materialized (
 select p.id,coalesce(b.website_review->>'status',p.website_status) status,b.website_review
 from public.colde_overture_places p left join public.colde_businesses b on
 b.user_id=p_user and b.provider='Overture Maps' and b.source_id=p.id and b.country=p.country
 and lower(trim(b.city))=p.city_key and trim(b.name)=trim(p.name) and b.category=p.category
 where p.country=p_country and p.city_key=p_city and p.release=p_release and p.category=p_category
 ), matches as materialized (
 select * from classified where p_filter='all' or status=p_filter or (p_filter='opportunity' and status<>'independent_website')
 ), page as (select * from matches where id>p_after order by id limit 51),
 details as (
 select p.id,p.name,p.websites,p.sources,r.status,r.website_review,
 (select count(*) from public.colde_overture_contacts c where (c.country,c.city_key,c.release,c.id)=(p.country,p.city_key,p.release,p.id)
 and not exists(select from public.colde_suppressions s where s.user_id=p_user and s.email=c.email)) candidates
 from page r join public.colde_overture_places p on p.id=r.id and p.country=p_country and p.city_key=p_city and p.release=p_release
 )
 select jsonb_build_object('total',(select count(*) from matches),
 'counts',coalesce((select jsonb_object_agg(status,n) from (select status,count(*) n from classified group by status) g),'{}'),
 'rows',coalesce((select jsonb_agg(to_jsonb(d) order by d.id) from details d),'[]'))
$$;
revoke all on function public.colde_opportunity_page(uuid,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.colde_opportunity_page(uuid,text,text,text,text,text,text) to service_role;
create function public.colde_save_opportunities(p_user uuid,p_campaign uuid,p_rows jsonb)
returns integer language plpgsql set search_path='' as $$
declare ids uuid[];
begin
 if jsonb_array_length(p_rows) not between 1 and 50 then raise exception 'Select 1 to 50 places'; end if;
 if p_campaign is not null and not exists(select from public.campaigns where user_id=p_user and id=p_campaign) then
   raise exception 'Campaign unavailable'; end if;
 with saved as (
 insert into public.colde_businesses(user_id,provider,source_id,name,country,city,category,classification)
 select p_user,'Overture Maps',r.source_id,r.name,r.country,r.city,r.category,r.classification
 from jsonb_to_recordset(p_rows) r(source_id text,name text,country text,city text,category text,classification jsonb)
 on conflict(user_id,provider,source_id) do update set name=excluded.name,classification=excluded.classification,
 website_review=case when trim(colde_businesses.name)=trim(excluded.name) and colde_businesses.country=excluded.country
 and lower(trim(colde_businesses.city))=lower(trim(excluded.city)) and colde_businesses.category=excluded.category then colde_businesses.website_review end,
 country=excluded.country,city=excluded.city,category=excluded.category returning id
 ) select array_agg(id) into ids from saved;
 if p_campaign is not null then
 insert into public.colde_campaign_businesses select p_user,p_campaign,unnest(ids) on conflict do nothing;
 end if;
 return cardinality(ids);
end $$;
create function public.colde_opportunity_counts(p_user uuid,p_markets text[],p_countries jsonb)
returns table(campaign_id uuid,matching bigint,saved bigint,reviewed bigint,candidates bigint,contacts bigint,eligible bigint,drafts bigint,approved bigint,queued bigint,processing bigint,failed bigint,blocked bigint,uncertain bigint,accepted bigint,replies bigint)
language sql stable set search_path='' as $$
select c.id,regional.matching,b.saved,b.reviewed,k.candidates,a.contacts,a.eligible,t.drafts,j.approved,j.queued,j.processing,j.failed,j.blocked,j.uncertain,e.accepted,e.replies
from public.campaigns c
left join lateral (
 select (public.colde_opportunity_page(p_user,r.country,r.city_key,r.release,c.niche,'opportunity','')->>'total')::bigint matching
 from public.colde_overture_regions r where r.active and r.city_key=lower(trim(c.city))
 and r.country=p_countries->>lower(trim(c.country))
) regional on true
cross join lateral (select count(*) saved,count(*) filter(where b.website_review is not null or b.classification->>'review_status'='reviewed') reviewed from public.colde_campaign_businesses l join public.colde_businesses b on b.id=l.business_id where l.campaign_id=c.id) b
cross join lateral (
 select count(distinct k.email) candidates from public.colde_campaign_businesses l
 join public.colde_businesses b on b.id=l.business_id and b.provider='Overture Maps'
 join public.colde_overture_regions r on r.active and r.country=b.country and r.city_key=lower(trim(b.city))
 join public.colde_overture_places p on (p.country,p.city_key,p.release,p.id)=(r.country,r.city_key,r.release,b.source_id)
   and trim(p.name)=trim(b.name) and p.category=b.category
 join public.colde_overture_contacts k on (k.country,k.city_key,k.release,k.id)=(p.country,p.city_key,p.release,p.id)
 where l.campaign_id=c.id and not exists(select from public.colde_suppressions s where s.user_id=p_user and s.email=k.email)
) k
cross join lateral (select count(*) contacts,count(*) filter(where a.country=any(p_markets) and length(a.permission)>0 and a.reviewed_at>now()-interval '180 days' and not exists(select from public.colde_suppressions s where s.user_id=p_user and s.email=a.email)) eligible from public.colde_contacts a join public.colde_campaign_businesses l on a.business_id=l.business_id where a.user_id=p_user and l.campaign_id=c.id) a
cross join lateral (select count(*) drafts from public.colde_tasks t where t.user_id=p_user and t.campaign_id=c.id and kind='draft' and status='completed'
 and t.result is not null and not exists (
   select from public.colde_jobs j where j.user_id=p_user and j.draft_task_id=t.id
 )) t
cross join lateral (select count(*) approved,count(*) filter(where status='pending') queued,count(*) filter(where status in ('dispatching','leased')) processing,count(*) filter(where status='failed') failed,count(*) filter(where status='blocked') blocked,count(*) filter(where status='uncertain') uncertain from public.colde_jobs where campaign_id=c.id and user_id=p_user) j
cross join lateral (select count(*) filter(where status='sent') accepted,count(*) filter(where replied) replies from public.emails_sent where campaign_id=c.id and user_id=p_user) e
where c.user_id=p_user
$$;
revoke all on function public.colde_save_opportunities(uuid,uuid,jsonb), public.colde_opportunity_counts(uuid,text[],jsonb) from public,anon,authenticated;
grant execute on function public.colde_save_opportunities(uuid,uuid,jsonb), public.colde_opportunity_counts(uuid,text[],jsonb) to service_role;
-- Keep the workspace review total consistent with individual campaign assessments.
create or replace function public.colde_workspace_pipeline(p_user uuid) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object(
   'website_review', (select count(*) from public.colde_businesses where user_id=p_user and website_review is null and classification->>'review_status' is distinct from 'reviewed' and classification->>'status' in ('unconfirmed','social_media_only','third_party_listing_only')),
   'drafts_awaiting_approval', (select count(*) from public.colde_tasks t where t.user_id=p_user and t.kind='draft' and t.status='completed' and t.result is not null and not exists(select from public.colde_jobs j where j.user_id=p_user and j.draft_task_id=t.id)),
   'approved', (select count(*) from public.colde_jobs where user_id=p_user),
   'accepted', (select count(*) from public.emails_sent where user_id=p_user and status='sent'),
   'replies', (select count(*) from public.emails_sent where user_id=p_user and replied),
   'owner_test', exists(select from public.colde_subscriptions s join public.colde_audit a on a.user_id=s.user_id and a.action='owner_test_starter_30d' and s.expires_at=a.happened_at+interval '30 days' where s.user_id=p_user and s.plan='starter' and s.status='active' and s.subscription_id is null and s.expires_at>now())
 )
$$;
notify pgrst,'reload schema';
commit;
