-- The stand-ins left by the rename to Marea (#224) for the code that still uses the old names:
-- the views public.phase_saved_readings and public.phase_profiles, and public.phase_delete_my_data().
-- They must behave like the tables did: same privileges, row-level security checked for the caller,
-- defaults, upserts and triggers. Delete this file with the migration that drops them.
-- Run with `npm run test:db` against a local Supabase (see README).
begin;

create extension if not exists pgtap with schema extensions;

select plan(24);

-- Fixtures, created as the postgres superuser (bypasses RLS).
insert into auth.users (id, email, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'a@example.com', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.com', 'authenticated', 'authenticated');

insert into public.marea_profiles (id, user_id, name, is_self, birth_date, birth_place, lat, lon)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Me', true, '1990-01-01', 'Buenos Aires', -34.6, -58.4),
  ('bbbbbbbb-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Me', true, '1970-07-07', 'Berlin', 52.5, 13.4);

insert into public.marea_saved_readings (id, user_id, profile_id, calculated_for, reading)
values
  ('aaaaaaaa-1111-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-12-01T12:00:00Z', '{}'),
  ('bbbbbbbb-1111-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-000000000001', '2026-12-01T12:00:00Z', '{}');

-- What is left under the old names: the two views, the function and the foreign key the live
-- journal query names. Nothing else.
select is(
  (select array_agg(relname::text || ':' || relkind::text order by relname) from pg_class
     where relnamespace = 'public'::regnamespace and relname like 'phase\_%'),
  array['phase_profiles:v', 'phase_saved_readings:v'],
  'only the two views keep the old table names'
);
select is(
  (select array_agg(proname::text) from pg_proc where pronamespace = 'public'::regnamespace and proname like 'phase\_%'),
  array['phase_delete_my_data'],
  'only phase_delete_my_data() keeps the old function name'
);
select is(
  (select array_agg(conname::text) from pg_constraint where connamespace = 'public'::regnamespace and conname like 'phase\_%'),
  array['phase_saved_readings_profile_fkey'],
  'only the readings-to-people foreign key keeps its old name'
);
select is(
  (select count(*)::int from pg_trigger where tgname like 'phase\_%'),
  0,
  'no trigger keeps the old name'
);
select is(
  (select count(*)::int from pg_policies where schemaname = 'public' and policyname like '%Phase%'),
  0,
  'no policy keeps the old name'
);

-- How the views run and who may use them.
select ok(
  (select 'security_invoker=true' = any(reloptions) from pg_class where oid = 'public.phase_saved_readings'::regclass),
  'phase_saved_readings checks row-level security as the caller'
);
select ok(
  (select 'security_invoker=true' = any(reloptions) from pg_class where oid = 'public.phase_profiles'::regclass),
  'phase_profiles checks row-level security as the caller'
);
select ok(
  not has_table_privilege('anon', 'public.phase_saved_readings', 'select, insert, update, delete, truncate')
    and not has_table_privilege('anon', 'public.phase_profiles', 'select, insert, update, delete, truncate'),
  'anon has no privileges on the views'
);
select ok(
  not has_function_privilege('anon', 'public.phase_delete_my_data()', 'execute'),
  'anon cannot execute phase_delete_my_data()'
);
select ok(
  has_function_privilege('authenticated', 'public.phase_delete_my_data()', 'execute'),
  'authenticated can execute phase_delete_my_data()'
);

-- Signed in as A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select results_eq(
  $$ select id from public.phase_saved_readings $$,
  $$ values ('aaaaaaaa-1111-0000-0000-000000000001'::uuid) $$,
  'A reads only their own readings through the view'
);
select results_eq(
  $$ select id from public.phase_profiles $$,
  $$ values ('aaaaaaaa-0000-0000-0000-000000000001'::uuid) $$,
  'A reads only their own people through the view'
);

-- Saving as the live code does: no user_id, and a retried save upserts.
select lives_ok(
  $$ insert into public.phase_saved_readings (id, profile_id, calculated_for, reading)
     values ('aaaaaaaa-1111-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-12-02T12:00:00Z', '{"kind":"chart"}') $$,
  'A saves a reading through the view without giving user_id'
);
select is(
  (select user_id from public.marea_saved_readings where id = 'aaaaaaaa-1111-0000-0000-000000000002'),
  '11111111-1111-1111-1111-111111111111'::uuid,
  'the table fills in user_id with the caller'
);
select lives_ok(
  $$ insert into public.phase_saved_readings (id, calculated_for, reading)
     values ('aaaaaaaa-1111-0000-0000-000000000002', '2026-12-02T12:00:00Z', '{"kind":"transits"}')
     on conflict (id) do update set reading = excluded.reading $$,
  'a retried save upserts through the view'
);
select is(
  (select reading->>'kind' from public.marea_saved_readings where id = 'aaaaaaaa-1111-0000-0000-000000000002'),
  'transits',
  'the upsert replaced the reading'
);
select throws_ok(
  $$ insert into public.phase_saved_readings (id, user_id, calculated_for, reading)
     values ('aaaaaaaa-1111-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', '2026-12-02T12:00:00Z', '{}') $$,
  '42501', null, 'A cannot save a reading for B through the view'
);
select is_empty(
  $$ update public.phase_profiles set name = 'Changed' where id = 'bbbbbbbb-0000-0000-0000-000000000001' returning id $$,
  'A cannot edit B''s person through the view'
);

-- The details-changed trigger still fires through the view.
update public.phase_profiles set birth_place = 'La Plata' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.marea_saved_readings where profile_id is not null),
  0,
  'changing a person''s details through the view unlinks their readings'
);

select lives_ok(
  $$ insert into public.phase_profiles (name, birth_date, birth_place, lat, lon)
     values ('Ana', '1985-05-05', 'Madrid', 40.4, -3.7) $$,
  'A adds a person through the view, with the table''s defaults'
);
select throws_ok(
  $$ insert into public.phase_profiles (name, birth_date, birth_place, lat, lon)
     values (' ana ', '1985-05-05', 'Madrid', 40.4, -3.7) $$,
  '23505', null, 'the one-name-per-account rule still holds through the view'
);

-- Delete my data through the old function name.
select lives_ok($$ select public.phase_delete_my_data() $$, 'A can delete their data with phase_delete_my_data()');
reset role;
select is(
  (select count(*)::int from public.marea_profiles where user_id = '11111111-1111-1111-1111-111111111111')
    + (select count(*)::int from public.marea_saved_readings where user_id = '11111111-1111-1111-1111-111111111111'),
  0,
  'A has no people or readings left'
);
select is(
  (select count(*)::int from public.marea_profiles where user_id = '22222222-2222-2222-2222-222222222222')
    + (select count(*)::int from public.marea_saved_readings where user_id = '22222222-2222-2222-2222-222222222222'),
  2,
  'B keeps their person and reading'
);

select * from finish();
rollback;
