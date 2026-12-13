-- Lets a signed-in person delete their own account from the You tab.
-- Security definer because the app's role can't touch auth.users. It takes no
-- argument on purpose: the only account it can ever remove is the caller's.
-- Everything else goes with it through "on delete cascade".
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in.';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public;
revoke all on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;
