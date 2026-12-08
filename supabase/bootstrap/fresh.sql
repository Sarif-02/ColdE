-- Fresh Supabase projects only. Existing installations must start with a schema comparison.
-- Deliberately uses CREATE TABLE without IF NOT EXISTS so collisions abort the entire transaction.
begin;
create table public.profiles(
 id uuid primary key references auth.users on delete cascade, full_name text, agency_name text,
 email text, role text not null default 'user' check(role in ('user','admin','suspended')),
 daily_limit integer not null default 50, created_at timestamptz not null default now(),
 sender_email text, sender_connected boolean not null default false,
 sender_email_token text,sender_refresh_token text,sender_token_expires_at timestamptz
);
create function public.colde_profile_on_signup() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,email,full_name,agency_name)
 values(new.id,new.email,left(new.raw_user_meta_data->>'full_name',200),left(new.raw_user_meta_data->>'agency_name',200));
 return new;
end $$;
revoke all on function public.colde_profile_on_signup() from public,anon,authenticated;
create trigger colde_new_user after insert on auth.users for each row execute function public.colde_profile_on_signup();
create table public.campaigns(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles on delete cascade,
 name text not null,niche text,country text,city text,email_type text,manual_template text,
 briefing_why text,briefing_offer text,briefing_instructions text,must_include text,must_not_include text,
 daily_limit integer not null check(daily_limit>0),duration_start date,duration_end date,timezone text,
 send_time_start time,send_time_end time,send_monday boolean,send_tuesday boolean,send_wednesday boolean,
 send_thursday boolean,send_friday boolean,send_saturday boolean,send_sunday boolean,
 status text not null,emails_sent_today integer not null default 0,last_sent_date date,
 send_follow_up boolean not null default false,follow_up_days integer not null default 3,created_at timestamptz not null default now()
);
create table public.emails_sent(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles on delete cascade,
 campaign_id uuid references public.campaigns on delete set null,recipient_email text not null,business_name text,
 niche text,country text,city text,email_subject text,email_body text,status text not null,replied boolean not null default false,
 sent_at timestamptz not null default now()
);
create index colde_emails_user_time on public.emails_sent(user_id,sent_at desc);
create table public.portfolio_links(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles on delete cascade,
 label text,url text not null,description text,ai_summary text,last_scanned timestamptz,created_at timestamptz not null default now()
);
create table public.daily_stats(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles on delete cascade,
 date date not null,emails_sent integer not null default 0,daily_limit integer,unique(user_id,date)
);
do $$ declare t text;begin
 foreach t in array array['profiles','campaigns','emails_sent','portfolio_links','daily_stats'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
commit;
