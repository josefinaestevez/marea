-- public.marea_keepalive() (the keep-alive workflow's query).
-- Run with `npm run test:db` against a local Supabase (see README).
begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

select ok(
  has_function_privilege('anon', 'public.marea_keepalive()', 'execute'),
  'anon can execute marea_keepalive()'
);
select is(
  (select prosecdef from pg_proc where oid = 'public.marea_keepalive()'::regprocedure),
  false,
  'marea_keepalive() runs as the caller (security invoker)'
);

set local role anon;
select is(public.marea_keepalive(), true, 'marea_keepalive() answers true to anon');
select throws_ok(
  'select count(*) from public.marea_profiles',
  '42501',
  null,
  'anon still cannot read marea_profiles'
);

select * from finish();
rollback;
