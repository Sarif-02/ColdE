begin;
create function public.colde_retention(p_days integer,p_dry boolean default true) returns jsonb language plpgsql set search_path='' as $$
declare deadline timestamptz; n integer; begin
 if p_days<30 or p_days>3650 then raise exception 'Choose a retention period between 30 and 3650 days';end if;
 deadline=now()-make_interval(days=>p_days);
 select count(*) into n from public.campaign_runs where ran_at<deadline;
 if not p_dry then
 delete from public.campaign_runs where ran_at<deadline;
 delete from public.colde_audit where happened_at<deadline;
 delete from public.colde_rate_buckets where since_at<now()-interval '2 days';
 -- Preserve suppression and billing records. Retain ambiguous jobs for reconciliation.
 update public.colde_jobs set body='[removed]',subject='[removed]' where status in ('sent','blocked','failed') and approved_at<deadline and body<>'[removed]';
 update public.emails_sent set email_body='[removed]',email_subject='[removed]' where sent_at<deadline and email_body<>'[removed]';
 end if;
 return jsonb_build_object('dry_run',p_dry,'old_runs',n,'cutoff',deadline);
end $$;
revoke all on function public.colde_retention(integer,boolean) from public,anon,authenticated;
grant execute on function public.colde_retention(integer,boolean) to service_role;
commit;
