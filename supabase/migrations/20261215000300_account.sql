-- Spec 100 — account deletion (Play policy, DPDP Act). Deleting the auth user cascades to the tutor, batches and
-- students. The in-app entry point comes with spec 107.

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
