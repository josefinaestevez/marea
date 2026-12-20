-- Last step of the rename to Marea (#224). The live code uses the marea_ names now, so drop the
-- stand-ins 20261220120000_marea_rename.sql left for the code before it, and give the foreign key
-- from readings to people its new name (the app's journal query no longer names it).

drop function public.phase_delete_my_data();
drop view public.phase_saved_readings;
drop view public.phase_profiles;

alter table public.marea_saved_readings
  rename constraint phase_saved_readings_profile_fkey to marea_saved_readings_profile_fkey;
