begin;
create function public.colde_save_sender(p_user uuid,p_email text,p_provider text,p_cipher text) returns void language plpgsql set search_path='' as $$
begin
 insert into public.colde_senders(user_id,email,provider,ciphertext) values(p_user,p_email,p_provider,p_cipher)
 on conflict(user_id) do update set email=excluded.email,provider=excluded.provider,ciphertext=excluded.ciphertext,updated_at=now();
 update public.profiles set sender_connected=true,sender_email=p_email,sender_email_token=null,sender_refresh_token=null,sender_token_expires_at=null where id=p_user;
end $$;
create function public.colde_forget_sender(p_user uuid,p_cipher text default null) returns void language plpgsql set search_path='' as $$
begin
 delete from public.colde_senders where user_id=p_user and (p_cipher is null or ciphertext=p_cipher);
 if found or p_cipher is null then update public.profiles set sender_connected=false,sender_email=null,sender_email_token=null,sender_refresh_token=null,sender_token_expires_at=null where id=p_user; end if;
end $$;
revoke all on function public.colde_save_sender(uuid,text,text,text), public.colde_forget_sender(uuid,text) from public,anon,authenticated;
grant execute on function public.colde_save_sender(uuid,text,text,text), public.colde_forget_sender(uuid,text) to service_role;
commit;
