-- The app is called Marea now (#224): rename its tables, functions, triggers, policies, constraints
-- and indexes from phase_ to marea_.
--
-- The code that is live when this runs still asks for public.phase_saved_readings,
-- public.phase_profiles and public.phase_delete_my_data(), and its journal query names the foreign
-- key phase_saved_readings_profile_fkey. So this leaves stand-ins under those names: two views that
-- run as the caller (security_invoker, so the tables' row-level security still applies) and a
-- function that calls the renamed one. The foreign key keeps its name for now. A later migration
-- drops the stand-ins and renames the key once the code that uses the new names is live.

-- Tables
alter table public.phase_saved_readings rename to marea_saved_readings;
alter table public.phase_profiles rename to marea_profiles;

-- Constraints (renaming a primary key or unique constraint renames its index too)
alter table public.marea_saved_readings rename constraint phase_saved_readings_pkey to marea_saved_readings_pkey;
alter table public.marea_saved_readings
  rename constraint phase_saved_readings_reading_check to marea_saved_readings_reading_check;
alter table public.marea_saved_readings
  rename constraint phase_saved_readings_user_id_fkey to marea_saved_readings_user_id_fkey;

alter table public.marea_profiles rename constraint phase_profiles_pkey to marea_profiles_pkey;
alter table public.marea_profiles rename constraint phase_profiles_id_user_id_key to marea_profiles_id_user_id_key;
alter table public.marea_profiles rename constraint phase_profiles_user_id_fkey to marea_profiles_user_id_fkey;
alter table public.marea_profiles rename constraint phase_profiles_name_check to marea_profiles_name_check;
alter table public.marea_profiles rename constraint phase_profiles_birth_date_check to marea_profiles_birth_date_check;
alter table public.marea_profiles rename constraint phase_profiles_birth_place_check to marea_profiles_birth_place_check;
alter table public.marea_profiles rename constraint phase_profiles_lat_check to marea_profiles_lat_check;
alter table public.marea_profiles rename constraint phase_profiles_lon_check to marea_profiles_lon_check;
alter table public.marea_profiles
  rename constraint phase_profiles_solar_return_place_check to marea_profiles_solar_return_place_check;

-- Other indexes
alter index public.phase_saved_readings_owner_date_idx rename to marea_saved_readings_owner_date_idx;
alter index public.phase_saved_readings_profile_idx rename to marea_saved_readings_profile_idx;
alter index public.phase_profiles_owner_idx rename to marea_profiles_owner_idx;
alter index public.phase_profiles_one_self_idx rename to marea_profiles_one_self_idx;
alter index public.phase_profiles_unique_name_idx rename to marea_profiles_unique_name_idx;

-- Policies
alter policy "Read own Phase readings" on public.marea_saved_readings rename to "Read own Marea readings";
alter policy "Save own Phase readings" on public.marea_saved_readings rename to "Save own Marea readings";
alter policy "Replace own Phase readings" on public.marea_saved_readings rename to "Replace own Marea readings";
alter policy "Delete own Phase readings" on public.marea_saved_readings rename to "Delete own Marea readings";
alter policy "Read own Phase profiles" on public.marea_profiles rename to "Read own Marea profiles";
alter policy "Add own Phase profiles" on public.marea_profiles rename to "Add own Marea profiles";
alter policy "Edit own Phase profiles" on public.marea_profiles rename to "Edit own Marea profiles";
alter policy "Delete own Phase profiles" on public.marea_profiles rename to "Delete own Marea profiles";

-- Triggers
alter trigger phase_saved_readings_row_limit on public.marea_saved_readings rename to marea_saved_readings_row_limit;
alter trigger phase_profiles_row_limit on public.marea_profiles rename to marea_profiles_row_limit;
alter trigger phase_profiles_details_changed on public.marea_profiles rename to marea_profiles_details_changed;

-- Functions. Renaming keeps their grants and the triggers that call them; the bodies that name a
-- table are replaced so they use the new names. marea_enforce_row_limit takes the table's name from
-- the trigger, so its body stays as it is.
alter function public.phase_enforce_row_limit() rename to marea_enforce_row_limit;
alter function public.phase_unlink_outdated_readings() rename to marea_unlink_outdated_readings;
alter function public.phase_delete_my_data() rename to marea_delete_my_data;

create or replace function public.marea_unlink_outdated_readings()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.marea_saved_readings
    set profile_id = null
    where profile_id = old.id and user_id = old.user_id;
  return new;
end;
$$;

-- Removes every saved person and reading for the caller in one transaction.
-- security invoker: row-level security still applies, so it can only touch the caller's rows.
create or replace function public.marea_delete_my_data()
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.marea_saved_readings where user_id = (select auth.uid());
  delete from public.marea_profiles where user_id = (select auth.uid());
$$;

-- Stand-ins for the code that is still live (dropped by a later migration). Simple views like these
-- can be written through: inserts take the tables' defaults (user_id = auth.uid()), upserts work, and
-- the tables' triggers fire. security_invoker makes row-level security check the caller, not the
-- view's owner.
create view public.phase_saved_readings with (security_invoker = true) as
  select * from public.marea_saved_readings;
create view public.phase_profiles with (security_invoker = true) as
  select * from public.marea_profiles;

revoke all on public.phase_saved_readings, public.phase_profiles from public, anon, authenticated;
grant select, insert, update, delete on public.phase_saved_readings, public.phase_profiles to authenticated;

create function public.phase_delete_my_data()
returns void
language sql
security invoker
set search_path = ''
as $$
  select public.marea_delete_my_data();
$$;

revoke execute on function public.phase_delete_my_data() from public, anon;
grant execute on function public.phase_delete_my_data() to authenticated;
