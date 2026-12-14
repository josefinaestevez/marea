-- The AI summaries and "What this means" paragraphs were removed from the app (#234), so nothing writes
-- or reads them any more. Delete what was stored: the birth chart summary kept on saved people
-- (20261210000000_phase_chart_summary.sql) and the summary and explanations kept inside saved readings.

drop trigger phase_profiles_clear_chart_summary on public.phase_profiles;
drop function public.phase_clear_outdated_chart_summary();
alter table public.phase_profiles drop column chart_summary;

-- Saved readings keep everything else as it was; only the AI text goes.
update public.phase_saved_readings
  set reading = reading - 'summary' - 'explanations'
  where reading ? 'summary' or reading ? 'explanations';
