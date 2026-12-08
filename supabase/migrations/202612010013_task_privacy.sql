begin;
-- Purge short-lived input/result material and serialize erasure against imports.
create function public.colde_import_guard() returns trigger language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,0));
 if exists(select 1 from public.colde_suppressions where user_id=new.user_id and email=new.email and reason='deleted') then return null; end if;
 return new;
end $$;
create trigger colde_import_guard before insert on public.colde_contacts for each row execute function public.colde_import_guard();

create or replace function public.colde_delete_contact(p_user uuid,p_contact uuid) returns void language plpgsql set search_path='' as $$
declare addr text; begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 select email into strict addr from public.colde_contacts where id=p_contact and user_id=p_user for update;
 if exists(select 1 from public.colde_jobs where contact_id=p_contact and status in ('dispatching','uncertain')) then raise exception 'Resolve pending provider outcome before erasure'; end if;
 perform public.colde_suppress(p_user,addr,'deleted');
 update public.colde_suppressions set reason='deleted' where user_id=p_user and email=addr;
 update public.colde_tasks set payload='{}',result=null,lease=null,status='failed',reason='Contact erased'
 where user_id=p_user and (position(lower(addr) in lower(payload::text))>0 or position(lower(addr) in lower(result::text))>0);
 delete from public.emails_sent where user_id=p_user and lower(recipient_email)=addr;
 delete from public.colde_contacts where id=p_contact and user_id=p_user;
end $$;
create function public.colde_expire_tasks() returns void language sql set search_path='' as $$
 delete from public.colde_tasks where created_at<now()-interval '1 day' and (status in ('completed','failed','pending') or lease_until<now())
$$;
create function public.colde_job_counts(p_user uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_object_agg(status,n),'{}') from (select status,count(*) n from public.colde_jobs where user_id=p_user group by status) counts
$$;
revoke all on function public.colde_import_guard(),public.colde_expire_tasks(),public.colde_job_counts(uuid) from public,anon,authenticated;
grant execute on function public.colde_import_guard(),public.colde_expire_tasks(),public.colde_job_counts(uuid) to service_role;
commit;
