begin;
create function public.colde_workspace_health(p_user uuid) returns jsonb
language sql stable set search_path='' as $$
 with latest as (
   select distinct on (campaign_id) campaign_id,ran_at,reason
   from public.campaign_runs where user_id=p_user and campaign_id is not null
   order by campaign_id,ran_at desc,id desc
 )
 select jsonb_build_object(
   'last_run',greatest((select max(ran_at) from latest),(select ran_at from public.colde_ticks where user_id=p_user)),
   'last_reply_check',(select max(sync_at) from public.colde_jobs where user_id=p_user),
   'campaigns',coalesce((select jsonb_object_agg(campaign_id,reason) from latest),'{}'::jsonb),
   'discovery',(select jsonb_build_object('status',status,'reason',reason,'started',created_at)
      from public.colde_tasks where user_id=p_user and kind='discovery' order by created_at desc limit 1)
 )
$$;
revoke all on function public.colde_workspace_health(uuid) from public,anon,authenticated;
grant execute on function public.colde_workspace_health(uuid) to service_role;
commit;
