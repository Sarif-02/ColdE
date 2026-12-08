begin;
create function public.colde_delete_contact(p_user uuid,p_contact uuid) returns void language plpgsql set search_path='' as $$
declare addr text; begin
 select email into strict addr from public.colde_contacts where id=p_contact and user_id=p_user for update;
 if exists(select 1 from public.colde_jobs where contact_id=p_contact and status in ('dispatching','uncertain')) then raise exception 'Resolve pending provider outcome before erasure'; end if;
 perform public.colde_suppress(p_user,addr,'deleted');
 delete from public.emails_sent where user_id=p_user and recipient_email=addr;
 delete from public.colde_contacts where id=p_contact and user_id=p_user;
end $$;
revoke all on function public.colde_delete_contact(uuid,uuid) from public,anon,authenticated;
grant execute on function public.colde_delete_contact(uuid,uuid) to service_role;
commit;
