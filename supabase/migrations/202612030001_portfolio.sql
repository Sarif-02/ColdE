begin;
alter table public.portfolio_links
  add column if not exists description text,
  add column highlight text,
  add column scan_status text,
  add column scan_reason text,
  add column scan_task_id uuid;
alter table public.colde_tasks drop constraint colde_tasks_kind_check,
  add constraint colde_tasks_kind_check check(kind in ('discovery','draft','contact_import','business_import','portfolio_scan'));
-- Legacy duplicates remain intact. Serialize submissions by owner and canonical URL.
create function public.colde_queue_portfolio(p_user uuid,p_url text,p_label text,p_description text,p_highlight text,p_link uuid)
returns jsonb language plpgsql set search_path='' as $$
declare link public.portfolio_links%rowtype; task uuid;
begin
  if p_link is null then
    perform pg_advisory_xact_lock(hashtextextended(p_user::text || p_url,0));
    select * into link from public.portfolio_links where user_id=p_user and url=p_url order by id limit 1;
    if found then return jsonb_build_object('duplicate',true,'id',link.id); end if;
  else
    select * into link from public.portfolio_links where id=p_link and user_id=p_user for update;
    if not found then return jsonb_build_object('missing',true); end if;
    if exists(select from public.colde_tasks where id=link.scan_task_id and user_id=p_user and status in ('pending','running')) then
      return jsonb_build_object('id',link.id,'taskId',link.scan_task_id);
    end if;
  end if;
  if not public.colde_rate(p_user::text || ':portfolio_scan',60,8) then return jsonb_build_object('limited',true); end if;
  if p_link is null then
    insert into public.portfolio_links(user_id,url,label,description,highlight)
    values(p_user,p_url,p_label,p_description,p_highlight) returning * into link;
  end if;
  insert into public.colde_tasks(user_id,kind,payload) values(p_user,'portfolio_scan',jsonb_build_object('linkId',link.id)) returning id into task;
  update public.portfolio_links set scan_status='pending',scan_reason=null,scan_task_id=task where id=link.id;
  return jsonb_build_object('id',link.id,'taskId',task);
end $$;

-- Only the current task may publish a summary, in the transaction that closes its lease.
create function public.colde_portfolio_progress() returns trigger language plpgsql set search_path='' as $$
begin
  update public.portfolio_links set
    scan_status=case new.status when 'running' then 'scanning' when 'failed' then coalesce(new.result->>'scanStatus','failed') else new.status end,
    scan_reason=new.reason,
    ai_summary=case when new.status='completed' then new.result->>'summary' else ai_summary end,
    last_scanned=case when new.status='completed' then now() else last_scanned end
  where id=(old.payload->>'linkId')::uuid and user_id=new.user_id and scan_task_id=new.id;
  return new;
end $$;
create trigger colde_portfolio_progress after update of status on public.colde_tasks
 for each row when (new.kind='portfolio_scan') execute function public.colde_portfolio_progress();
create or replace function public.colde_expire_tasks() returns void language plpgsql set search_path='' as $$
begin
 update public.colde_tasks set status='failed',reason='Task expired. Retry from the dashboard.',payload='{}',lease=null
 where created_at<now()-interval '1 day' and (status='pending' or (status='running' and lease_until<now()));
 delete from public.colde_tasks where created_at<now()-interval '1 day' and status in ('completed','failed');
end $$;
revoke insert,update on public.portfolio_links from authenticated;
grant select,delete on public.portfolio_links to authenticated;
grant select,insert,update,delete on public.portfolio_links to service_role;
revoke all on function public.colde_queue_portfolio(uuid,text,text,text,text,uuid),public.colde_portfolio_progress() from public,anon,authenticated;
grant execute on function public.colde_queue_portfolio(uuid,text,text,text,text,uuid),public.colde_portfolio_progress() to service_role;
notify pgrst,'reload schema';
commit;
