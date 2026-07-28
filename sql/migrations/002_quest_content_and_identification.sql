-- 002: canon quest content fields + Identification mechanic
-- Run in the Supabase SQL editor against the live project.
-- Adds narrative fields to quests (needed to actually deliver the canon
-- content, not just capture_type/target_hint), a quest_type discriminator
-- for the 3 pure-identification tasks that have no capture at all, and the
-- Identification mechanic itself as its own table (locked decision, kept
-- separate from the unused peer_reviews table).

alter table public.quests
  alter column capture_type drop not null,
  alter column target_hint drop not null;

alter table public.quests
  add column quest_type text not null default 'capture'
    check (quest_type in ('capture', 'identification')),
  add column speaker text not null default 'unknown',
  add column played_as text not null default 'protagonist'
    check (played_as in ('protagonist', 'counterpart')),
  add column after_submit_text text not null default '';

-- Drop the defaults now that they've backfilled existing rows — every new
-- row going forward must set these explicitly.
alter table public.quests
  alter column speaker drop default,
  alter column after_submit_text drop default;

alter table public.quests
  add constraint quests_type_fields_check check (
    (quest_type = 'capture' and capture_type is not null and target_hint is not null)
    or
    (quest_type = 'identification' and capture_type is null and target_hint is null)
  );

-- IDENTIFICATION -----------------------------------------------------------
-- A player reviewing one of their own prior submissions (narratively framed
-- as playing a counterpart character) and labeling a detail in it. Genuinely
-- separate mechanic from peer_reviews (deferred peer-moderation voting) —
-- this is compensable, revenue-tied labeling work.
create table public.identifications (
  id uuid primary key default uuid_generate_v4(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  submission_id uuid not null references public.submissions(id) on delete cascade,
  identifying_user_id uuid not null references public.users(id) on delete cascade,
  label text not null,
  points_awarded integer not null default 0,
  created_at timestamptz not null default now()
);
create index identifications_user_id_idx on public.identifications(identifying_user_id);

alter table public.identifications enable row level security;

create policy identifications_self_rw on public.identifications
  for all using (auth.uid() = identifying_user_id) with check (auth.uid() = identifying_user_id);
