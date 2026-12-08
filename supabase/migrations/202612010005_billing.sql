begin;
create function public.colde_billing_event(p_id text,p_created bigint,p_user uuid,p_plan text,p_status text,p_end timestamptz,p_customer text,p_subscription text) returns void language plpgsql set search_path='' as $$
begin
 insert into public.colde_webhook_events(id) values(p_id) on conflict do nothing;
 if not found then return; end if;
 insert into public.colde_subscriptions(user_id,plan,status,expires_at,customer_id,subscription_id,event_at) values(p_user,p_plan,p_status,p_end,p_customer,p_subscription,p_created)
 on conflict(user_id) do update set plan=excluded.plan,status=excluded.status,expires_at=excluded.expires_at,customer_id=excluded.customer_id,subscription_id=excluded.subscription_id,event_at=excluded.event_at
 where public.colde_subscriptions.event_at<=p_created and (public.colde_subscriptions.customer_id is null or public.colde_subscriptions.customer_id=p_customer);
end $$;
revoke all on function public.colde_billing_event(text,bigint,uuid,text,text,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.colde_billing_event(text,bigint,uuid,text,text,timestamptz,text,text) to service_role;
commit;
