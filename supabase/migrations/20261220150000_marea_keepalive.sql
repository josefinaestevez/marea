-- A query anyone may run, so .github/workflows/supabase-keepalive.yml can keep the Free plan
-- project from pausing for inactivity through the REST API with the publishable key (#438).
-- It reads no table and returns nothing about the app's data.

create function public.marea_keepalive()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select true;
$$;

revoke execute on function public.marea_keepalive() from public;
grant execute on function public.marea_keepalive() to anon, authenticated;
