-- 003: Living Page layout columns
-- Run in the Supabase SQL editor against the live project.
--
-- Schema readiness for future manual page/slot curation, per the Living
-- Page build scope (Direct Instructions v46). The current client-side
-- assembly (src/lib/livingPageAssembly.ts) does NOT read these yet — it
-- mechanically slots the existing ordered quest list into fixed page
-- templates at render time, same as the v40 feasibility findings
-- recommended. These columns are here so a specific quest's page/slot can
-- be hand-pinned later without another migration.

alter table public.quests
  add column page_index integer,
  add column slot_key text;
