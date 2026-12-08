begin;
-- Carry current-month sends into the reservation ledger without queuing historical contacts.
-- UUID keys and the existing timezone type must pass the staging contract check.
insert into public.colde_usage(job_id,user_id,campaign_id,local_day,reserved_at)
 select e.id,e.user_id,e.campaign_id,
 (e.sent_at at time zone coalesce(z.name,'UTC'))::date,e.sent_at
 from public.emails_sent e left join public.campaigns c on c.id=e.campaign_id
 left join pg_timezone_names z on z.name=c.timezone
 where e.status='sent' and e.sent_at>=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC'
 and not exists(select 1 from public.colde_jobs j where j.email_log_id=e.id)
 on conflict(job_id) do nothing;
commit;
