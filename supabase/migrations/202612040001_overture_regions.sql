-- Public-source directory. Tenant-owned bookmarks and contacts remain separate.
begin;
create table public.colde_overture_regions (
  country text not null check (country ~ '^[A-Z]{2}$'),
  city_key text not null check (length(city_key) between 1 and 100),
  release text not null check (release ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[.][0-9]+$'),
  bbox jsonb not null,
  digest text not null check (digest ~ '^[0-9a-f]{64}$'),
  row_count integer not null check (row_count between 1 and 10000),
  active boolean not null default false,
  imported_at timestamptz not null default now(),
  primary key (country,city_key,release)
);
create unique index colde_overture_active on public.colde_overture_regions(country,city_key) where active;
create table public.colde_overture_places (
  country text not null, city_key text not null, release text not null,
  id text not null check (length(id) between 1 and 150),
  name text not null check (length(name)>0), category text not null,
  lon double precision not null check (lon between -180 and 180),
  lat double precision not null check (lat between -90 and 90),
  websites jsonb not null check (jsonb_typeof(websites)='array'),
  sources jsonb not null check (jsonb_typeof(sources)='array' and jsonb_array_length(sources)>0),
  primary key (country,city_key,release,id),
  foreign key (country,city_key,release) references public.colde_overture_regions on delete cascade
);
create index colde_overture_search on public.colde_overture_places(country,city_key,release,category,id);
alter table public.colde_overture_regions enable row level security;
alter table public.colde_overture_places enable row level security;
revoke all on public.colde_overture_regions,public.colde_overture_places from public,anon,authenticated,service_role;
grant select on public.colde_overture_regions,public.colde_overture_places to service_role;

create function public.colde_import_overture(p_country text,p_city text,p_release text,p_bbox jsonb,p_digest text,p_places jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare
  city text := lower(trim(p_city));
  previous text;
  n integer := jsonb_array_length(p_places);
begin
  if n is null or n not between 1 and 10000 or octet_length(p_places::text)>8388608
     or jsonb_typeof(p_bbox) is distinct from 'array' or jsonb_array_length(p_bbox)<>4 then
    raise exception 'Invalid regional extract';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_country||'/'||city,0));
  select digest into previous from public.colde_overture_regions
    where country=p_country and city_key=city and release=p_release;
  if found then
    if previous<>p_digest then raise exception 'Release already imported with a different checksum'; end if;
    return n;
  end if;
  if exists(select from public.colde_overture_regions where country=p_country and city_key=city and active
    and (split_part(release,'.',1),split_part(release,'.',2)::integer) >
        (split_part(p_release,'.',1),split_part(p_release,'.',2)::integer)) then
    raise exception 'Newer release already active';
  end if;
  insert into public.colde_overture_regions(country,city_key,release,bbox,digest,row_count)
    values(p_country,city,p_release,p_bbox,p_digest,n);
  insert into public.colde_overture_places(country,city_key,release,id,name,category,lon,lat,websites,sources)
    select p_country,city,p_release,id,name,category,lon,lat,websites,sources from jsonb_to_recordset(p_places)
      as r(id text,name text,category text,lon double precision,lat double precision,websites jsonb,sources jsonb)
    where lon between (p_bbox->>0)::float8 and (p_bbox->>2)::float8
      and lat between (p_bbox->>1)::float8 and (p_bbox->>3)::float8
      and category in ('Bakery','Restaurant','Cafe','Dentist','Gym','Salon','Florist');
  if (select count(*) from public.colde_overture_places where country=p_country and city_key=city and release=p_release)<>n then
    raise exception 'Invalid place category or coordinates';
  end if;
  update public.colde_overture_regions set active=false where country=p_country and city_key=city and active;
  update public.colde_overture_regions set active=true where country=p_country and city_key=city and release=p_release;
  return n;
end $$;
revoke all on function public.colde_import_overture(text,text,text,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.colde_import_overture(text,text,text,jsonb,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
