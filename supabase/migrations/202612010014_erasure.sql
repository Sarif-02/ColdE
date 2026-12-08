begin;
create function public.colde_erasure_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(old.id::text,0));
 if exists(select 1 from public.colde_jobs where user_id=old.id and status in ('leased','dispatching','uncertain'))
 or exists(select 1 from public.colde_subscriptions where user_id=old.id and
    ((subscription_id is not null and status not in ('canceled','incomplete_expired')) or checkout_until>now())) then
 raise exception 'Resolve deliveries and billing before deleting the account';
 end if;
 return old;
end $$;
revoke all on function public.colde_erasure_guard() from public,anon,authenticated;
create trigger colde_erasure_guard before delete on auth.users for each row execute function public.colde_erasure_guard();
commit;
