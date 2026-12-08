begin;
create table public.colde_tasks(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users on delete cascade,
 kind text not null check(kind in ('discovery','draft','contact_import','business_import')),payload jsonb not null,
 status text not null default 'pending' check(status in ('pending','running','completed','failed')),
 result jsonb, reason text, attempts integer not null default 0,
 available_at timestamptz not null default now(),lease uuid,lease_until timestamptz,created_at timestamptz not null default now()
);
alter table public.colde_tasks enable row level security;
revoke all on public.colde_tasks from public,anon,authenticated;
grant all on public.colde_tasks to service_role;
grant select(id,user_id,kind,status,reason,attempts,created_at) on public.colde_tasks to authenticated;
create policy colde_task_read on public.colde_tasks for select to authenticated using(user_id=auth.uid());
create index colde_tasks_available on public.colde_tasks(status,available_at);
create function public.colde_claim_task(p_id uuid default null) returns jsonb language plpgsql set search_path='' as $$
declare t public.colde_tasks%rowtype; begin
 update public.colde_tasks set status='failed',reason='Retry limit reached',payload='{}' where status='running' and lease_until<=now() and attempts>=3;
 select * into t from public.colde_tasks where (id=p_id or p_id is null) and available_at<=now() and attempts<3 and (status='pending' or (status='running' and lease_until<=now()))
 order by created_at limit 1 for update skip locked;
 if not found then return null;end if;
 update public.colde_tasks set status='running',attempts=attempts+1,lease=gen_random_uuid(),lease_until=now()+interval '90 seconds' where id=t.id returning * into t;
 return to_jsonb(t);
end $$;
create function public.colde_end_task(p_id uuid,p_lease uuid,p_result jsonb,p_error text,p_retry boolean) returns boolean language plpgsql set search_path='' as $$
begin
 update public.colde_tasks set
 status=case when p_error is null then 'completed' when p_retry and attempts<3 then 'pending' else 'failed' end,
 available_at=now()+interval '2 minutes',result=p_result,reason=p_error,
 payload=case when p_error is not null and p_retry and attempts<3 then payload else '{}'::jsonb end,lease=null
 where id=p_id and lease=p_lease and status='running'; return found;
end $$;
revoke all on function public.colde_claim_task(uuid),public.colde_end_task(uuid,uuid,jsonb,text,boolean) from public,anon,authenticated;
grant execute on function public.colde_claim_task(uuid),public.colde_end_task(uuid,uuid,jsonb,text,boolean) to service_role;
commit;
