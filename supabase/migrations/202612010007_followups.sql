begin;
create table public.colde_audit(
 id bigint generated always as identity primary key,user_id uuid not null references auth.users on delete cascade,
 action text not null, record_id uuid, happened_at timestamptz not null default now()
);
alter table public.colde_audit enable row level security;
revoke all on public.colde_audit from public,anon,authenticated;
grant all on public.colde_audit to service_role;
grant usage,select on sequence public.colde_audit_id_seq to service_role;
grant select on public.colde_audit to authenticated;
create policy colde_audit_read on public.colde_audit for select to authenticated using(user_id=auth.uid());
create function public.colde_audit_contact() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='DELETE' and not exists(select 1 from auth.users where id=old.user_id) then return old;end if;
 if TG_OP='DELETE' then insert into public.colde_audit(user_id,action,record_id) values(old.user_id,'contact_deleted',old.id);return old;end if;
 insert into public.colde_audit(user_id,action,record_id) values(new.user_id, case when TG_OP='INSERT' then 'contact_added' when new.reviewed_at is not null then 'contact_reviewed' else 'contact_updated' end,new.id);
 return new;
end $$;
create trigger colde_audit_contact after insert or update or delete on public.colde_contacts for each row execute function public.colde_audit_contact();
create unique index colde_one_followup on public.colde_jobs(parent_job) where parent_job is not null;
create function public.colde_followups(p_user uuid) returns table(id uuid,email text,subject text,business text) language sql stable set search_path='' as $$
 select j.id,j.email,j.subject,ct.business from public.colde_jobs j join public.campaigns c on c.id=j.campaign_id and c.user_id=j.user_id join public.colde_contacts ct on ct.id=j.contact_id
 where j.user_id=p_user and j.parent_job is null and j.status='sent' and not j.replied and c.status='active' and c.send_follow_up
 and exists(select 1 from public.emails_sent e where e.id=j.email_log_id and not e.replied and e.sent_at<=now()-make_interval(days=>greatest(1,c.follow_up_days)))
 and not exists(select 1 from public.colde_suppressions s where s.user_id=j.user_id and s.email=j.email)
 and not exists(select 1 from public.colde_jobs f where f.parent_job=j.id) order by j.approved_at limit 50
$$;
create function public.colde_log_event(p_user uuid,p_log uuid,p_action text) returns void language plpgsql set search_path='' as $$
declare e public.emails_sent%rowtype; j uuid; begin
 select * into strict e from public.emails_sent where id=p_log and user_id=p_user for update;
 select id into j from public.colde_jobs where email_log_id=p_log and user_id=p_user;
 if p_action='replied' then
 update public.emails_sent set replied=true where id=p_log;
 if j is not null then perform public.colde_sync_reply(j,true);end if;
 elsif p_action='undo_reply' then
 update public.emails_sent set replied=false where id=p_log;
 update public.colde_jobs set replied=false where id=j;
 elsif p_action='permanent_bounce' then perform public.colde_suppress(p_user,lower(e.recipient_email),'permanent_bounce');
 else raise exception 'Unknown disposition';end if;
 insert into public.colde_audit(user_id,action,record_id) values(p_user,p_action,p_log);
end $$;
-- Credentials have already been checked by the server before these calls.
revoke update(replied) on public.emails_sent from authenticated;
revoke all on function public.colde_followups(uuid),public.colde_log_event(uuid,uuid,text),public.colde_audit_contact() from public,anon,authenticated;
grant execute on function public.colde_followups(uuid),public.colde_log_event(uuid,uuid,text),public.colde_audit_contact() to service_role;
commit;
