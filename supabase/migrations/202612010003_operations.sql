begin;
-- Apply restrictive barriers alongside existing policies. Preserve a reviewed admin read path.
create function public.colde_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin')
$$;
revoke all on function public.colde_admin() from public,anon;
grant execute on function public.colde_admin() to authenticated;
do $$ declare t text; owner_col text; cols text; begin
 foreach t in array array['profiles','campaigns','portfolio_links','emails_sent','daily_stats'] loop
 owner_col=case when t='profiles' then 'id' else 'user_id' end;
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public, anon, authenticated',t);
 -- Existing explicit column grants must also be removed.
 select string_agg(quote_ident(column_name),',') into cols from information_schema.columns where table_schema='public' and table_name=t;
 execute format('revoke all (%s) on public.%I from public,anon,authenticated',cols,t);
 execute format('create policy colde_read_barrier on public.%I as restrictive for select to authenticated using (%I=auth.uid() or public.colde_admin())',t,owner_col);
 execute format('create policy colde_read on public.%I for select to authenticated using (%I=auth.uid() or public.colde_admin())',t,owner_col);
 execute format('create policy colde_write_barrier on public.%I as restrictive for update to authenticated using (%I=auth.uid()) with check (%I=auth.uid())',t,owner_col,owner_col);
 execute format('create policy colde_insert_barrier on public.%I as restrictive for insert to authenticated with check (%I=auth.uid())',t,owner_col);
 execute format('create policy colde_delete_barrier on public.%I as restrictive for delete to authenticated using (%I=auth.uid())',t,owner_col);
 if t='profiles' then
  select string_agg(quote_ident(column_name),',') into cols from information_schema.columns where table_schema='public' and table_name=t and column_name in ('id','email','full_name','agency_name','role','daily_limit','created_at','is_active','sender_connected','sender_email');
  execute format('grant select (%s),update(full_name,agency_name) on public.profiles to authenticated',cols);
 elsif t='emails_sent' then grant select, update(replied) on public.emails_sent to authenticated;
 elsif t='daily_stats' then grant select on public.daily_stats to authenticated;
 else execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 end if;
 execute format('create policy colde_edit on public.%I for update to authenticated using (%I=auth.uid()) with check (%I=auth.uid())',t,owner_col,owner_col);
 if t in ('campaigns','portfolio_links') then
 execute format('create policy colde_insert on public.%I for insert to authenticated with check (%I=auth.uid())',t,owner_col);
 execute format('create policy colde_delete on public.%I for delete to authenticated using (%I=auth.uid())',t,owner_col);
 end if;
 end loop;
end $$;
create table public.colde_ticks(user_id uuid primary key references auth.users on delete cascade, ran_at timestamptz not null default now());
alter table public.colde_ticks enable row level security;
revoke all on public.colde_ticks from public,authenticated,anon;
grant all on public.colde_ticks to service_role;
create function public.colde_due(p_max integer) returns setof public.campaigns language sql stable set search_path='' as $$
 select c.* from public.campaigns c left join lateral(select max(ran_at) at from public.campaign_runs r where r.campaign_id=c.id) r on true where c.status='active' order by r.at nulls first,c.id limit p_max
$$;
create function public.colde_direct_due(p_max integer) returns table(user_id uuid) language sql stable set search_path='' as $$
 select j.user_id from public.colde_jobs j left join public.colde_ticks t using(user_id) where j.campaign_id is null and j.status in ('pending','leased','dispatching')
 group by j.user_id,t.ran_at order by t.ran_at nulls first,j.user_id limit p_max
$$;
create function public.colde_suppress(p_user uuid,p_email text,p_reason text) returns void language plpgsql set search_path='' as $$
begin
 insert into public.colde_suppressions values(p_user,p_email,p_reason,now()) on conflict do nothing;
 update public.colde_contacts set reviewed_at=null,permission=null where user_id=p_user and email=p_email;
 update public.colde_jobs set status='blocked',reason=p_reason where user_id=p_user and email=p_email and status in ('pending','leased');
 delete from public.colde_usage u using public.colde_jobs j where j.id=u.job_id and j.status='blocked' and j.user_id=p_user and j.email=p_email;
end $$;
do $$ declare f regprocedure; begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in ('colde_due','colde_direct_due','colde_suppress') loop
 execute format('revoke all on function %s from public,anon,authenticated',f);
 execute format('grant execute on function %s to service_role',f);
 end loop; end $$;
commit;
