-- Nothing in the database keeps the app's old name (#224).
-- Run with `npm run test:db` against a local Supabase (see README).
begin;

create extension if not exists pgtap with schema extensions;

select plan(5);

select is(
  (select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relname like 'phase\_%'),
  0,
  'no table, view or index keeps the old name'
);
select is(
  (select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname like 'phase\_%'),
  0,
  'no function keeps the old name'
);
select is(
  (select count(*)::int from pg_constraint where connamespace = 'public'::regnamespace and conname like 'phase\_%'),
  0,
  'no constraint keeps the old name'
);
select is((select count(*)::int from pg_trigger where tgname like 'phase\_%'), 0, 'no trigger keeps the old name');
select is(
  (select count(*)::int from pg_policies where schemaname = 'public' and policyname like '%Phase%'),
  0,
  'no policy keeps the old name'
);

select * from finish();
rollback;
