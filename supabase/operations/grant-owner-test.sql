-- Run through an authenticated database administrator connection with psql -v owner_id=<verified-auth-uuid>.
-- Grants 30 days of Starter testing. Running it again during the grant does not extend the end date.
begin;
with recipient as (
  select u.id from auth.users u join public.profiles p on p.id = u.id
  where u.id = :'owner_id'::uuid and u.email_confirmed_at is not null and p.role = 'admin'
), granted as (
  insert into public.colde_subscriptions(user_id, plan, status, expires_at)
  select id, 'starter', 'active', now() + interval '30 days' from recipient
  on conflict (user_id) do update
    set plan = excluded.plan, status = excluded.status, expires_at = excluded.expires_at
    where colde_subscriptions.subscription_id is null
      and colde_subscriptions.customer_id is null
      and colde_subscriptions.expires_at <= now()
      and coalesce(colde_subscriptions.checkout_until, '-infinity') <= now()
  returning user_id
)
insert into public.colde_audit(user_id, action, record_id, happened_at)
select user_id, 'owner_test_starter_30d', user_id, now() from granted;
commit;
