-- OPTIONAL, and it permanently deletes data.
-- Only for reusing the old Alpine Tracker Supabase project: removes its tables,
-- whose policies let anyone with the public key read and write them.
-- Not needed on a new project.
drop table if exists public.reports;
drop table if exists public.geofences;
drop table if exists public.devices;
