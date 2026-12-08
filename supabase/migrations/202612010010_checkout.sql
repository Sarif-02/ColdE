begin;
alter table public.colde_subscriptions add column checkout_plan text, add column checkout_until timestamptz,add column checkout_nonce uuid;
create function public.colde_checkout(p_user uuid,p_plan text) returns uuid language plpgsql set search_path='' as $$
declare s public.colde_subscriptions%rowtype; begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 select * into strict s from public.colde_subscriptions where user_id=p_user for update;
 if s.subscription_id is not null and s.status not in ('canceled','incomplete_expired') then raise exception 'Manage existing subscription in portal'; end if;
 if s.checkout_until>now() then
  if s.checkout_plan=p_plan then return s.checkout_nonce; end if;
  raise exception 'A checkout is already open for another plan';
 end if;
 update public.colde_subscriptions set checkout_plan=p_plan,checkout_nonce=gen_random_uuid(),checkout_until=now()+interval '32 minutes' where user_id=p_user returning checkout_nonce into s.checkout_nonce;
 return s.checkout_nonce;
end $$;
create function public.colde_trial_plan(p_user uuid,p_plan text) returns boolean language plpgsql set search_path='' as $$
begin
 update public.colde_subscriptions set plan=p_plan where user_id=p_user and subscription_id is null and status='trialing' and expires_at>now();
 return found;
end $$;
revoke all on function public.colde_checkout(uuid,text),public.colde_trial_plan(uuid,text) from public,anon,authenticated;
grant execute on function public.colde_checkout(uuid,text),public.colde_trial_plan(uuid,text) to service_role;
commit;
