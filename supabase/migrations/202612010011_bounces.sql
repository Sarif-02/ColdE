begin;
create table public.colde_bounce_events(user_id uuid not null references auth.users on delete cascade,event_id text not null,job_id uuid,at timestamptz default now(),primary key(user_id,event_id));
alter table public.colde_bounce_events enable row level security;
revoke all on public.colde_bounce_events from public,authenticated,anon;
grant all on public.colde_bounce_events to service_role;
create function public.colde_bounce(p_event text,p_user uuid,p_message text,p_email text) returns boolean language plpgsql set search_path='' as $$
declare j public.colde_jobs%rowtype;begin
 select * into j from public.colde_jobs where user_id=p_user and message_id=p_message and email=p_email and status='sent';
 if not found then return false;end if;
 insert into public.colde_bounce_events(user_id,event_id,job_id) values(p_user,p_event,j.id) on conflict do nothing;
 if found then perform public.colde_log_event(p_user,j.email_log_id,'permanent_bounce');end if;
 return true;
end $$;
revoke all on function public.colde_bounce(text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.colde_bounce(text,uuid,text,text) to service_role;
commit;
