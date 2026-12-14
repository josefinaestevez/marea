-- The AI summaries are gone (#234): no chart_summary column or its trigger and function, and saved
-- readings keep no summary or explanations. Run with `npm run test:db` against a local Supabase (see README).
begin;

create extension if not exists pgtap with schema extensions;

select plan(5);

select hasnt_column('public', 'phase_profiles', 'chart_summary', 'phase_profiles has no chart_summary');
select hasnt_trigger('public', 'phase_profiles', 'phase_profiles_clear_chart_summary', 'the clearing trigger is gone');
select hasnt_function('public', 'phase_clear_outdated_chart_summary', 'the clearing function is gone');
select is(
  (select count(*)::int from public.phase_saved_readings where reading ? 'summary'),
  0,
  'no saved reading keeps a summary'
);
select is(
  (select count(*)::int from public.phase_saved_readings where reading ? 'explanations'),
  0,
  'no saved reading keeps explanations'
);

select * from finish();
rollback;
