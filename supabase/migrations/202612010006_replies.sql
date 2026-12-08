begin;
create function public.colde_sync_reply(p_job uuid,p_replied boolean) returns void language plpgsql set search_path='' as $$
declare j public.colde_jobs%rowtype; begin
 update public.colde_jobs set sync_at=now(),replied=replied or p_replied where id=p_job and status='sent' returning * into j;
 if found and p_replied then
 update public.emails_sent set replied=true where id=j.email_log_id and user_id=j.user_id;
 update public.colde_jobs set status='blocked',reason='recipient_replied' where user_id=j.user_id and email=j.email and status in ('pending','leased') and approved_at<=now();
 delete from public.colde_usage u using public.colde_jobs b where b.id=u.job_id and b.user_id=j.user_id and b.email=j.email and b.status='blocked';
 end if;
end $$;
revoke all on function public.colde_sync_reply(uuid,boolean) from public,anon,authenticated;
grant execute on function public.colde_sync_reply(uuid,boolean) to service_role;
commit;
