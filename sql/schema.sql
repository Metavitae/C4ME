-- C4ME MVP schema — mirrors src/types/models.ts
-- Run this in the Supabase SQL editor once the project exists.
-- Row Level Security is enabled on every table; policies are intentionally
-- minimal for MVP (a user can read/write their own rows) — tighten before
-- any real buyer data export exists.

create extension if not exists "uuid-ossp";

-- USER ---------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key default uuid_generate_v4(),
  display_name text not null,
  device_id text not null unique,
  points_balance integer not null default 0,
  narrative_skin_pref text not null check (narrative_skin_pref in ('detective','adventure','romance')),
  created_at timestamptz not null default now(),
  banned_flag boolean not null default false
);

-- QUEST ----------------------------------------------------------------
-- quest_type = 'identification' rows have no capture_type/target_hint —
-- they're reviewing one of the player's own past submissions, not a new
-- capture. See the quests_type_fields_check constraint below.
create table if not exists public.quests (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  narrative_skin text not null check (narrative_skin in ('detective','adventure','romance')),
  description text not null,
  quest_type text not null default 'capture' check (quest_type in ('capture','identification')),
  capture_type text check (capture_type in ('photo','video','audio_ambient')),
  target_hint text,
  -- Display name of the character narrating this task (e.g. "Robert",
  -- "Priya"), and which of the skin's two playable characters they are.
  -- Flavor-only for now — no real character-select/dual-authorship exists
  -- yet, so this doesn't gate anything mechanically.
  speaker text not null,
  played_as text not null check (played_as in ('protagonist','counterpart')),
  -- Reaction copy shown after a successful submission/identification —
  -- the actual narrative payoff, distinct from the pre-task description.
  after_submit_text text not null,
  point_reward integer not null default 10,
  geo_constraint jsonb, -- { lat, lon, radius_m } or null
  active_bool boolean not null default true,
  expires_at timestamptz,
  constraint quests_type_fields_check check (
    (quest_type = 'capture' and capture_type is not null and target_hint is not null)
    or
    (quest_type = 'identification' and capture_type is null and target_hint is null)
  )
);

-- SUBMISSION -------------------------------------------------------------
create table if not exists public.submissions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  quest_id uuid not null references public.quests(id) on delete cascade,
  media_type text not null check (media_type in ('photo','video','audio_ambient')),
  storage_path text not null, -- blurred media only, never the raw capture
  gps_lat double precision not null,
  gps_lon double precision not null,
  device_timestamp timestamptz not null,
  -- Which of the skin's two playable characters this was captured as (Story
  -- Bible, dual-playable-character pattern — protagonist is always the
  -- grounded human role; counterpart is Sentinel/the astronomer/the director
  -- depending on narrative_skin). Every skin has exactly these two roles, so
  -- this stays generic rather than skin-specific.
  played_as text not null check (played_as in ('protagonist','counterpart')),
  auto_blur_applied boolean not null default false,
  auto_vision_status text check (auto_vision_status in ('pass','flag','fail')),
  auto_vision_confidence real,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','flagged_for_review')),
  reviewed_by text,
  points_awarded integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists submissions_user_id_idx on public.submissions(user_id);
create index if not exists submissions_status_idx on public.submissions(status);

-- IDENTIFICATION ------------------------------------------------------------
-- A player reviewing one of their own prior submissions (narratively framed
-- as playing a counterpart character) and labeling a detail in it. Genuinely
-- separate mechanic from peer_reviews below (deferred peer-moderation
-- voting) — this is compensable, revenue-tied labeling work, core to the
-- business (labeled data sells for more to buyers than raw capture alone).
create table if not exists public.identifications (
  id uuid primary key default uuid_generate_v4(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  submission_id uuid not null references public.submissions(id) on delete cascade,
  identifying_user_id uuid not null references public.users(id) on delete cascade,
  label text not null,
  points_awarded integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists identifications_user_id_idx on public.identifications(identifying_user_id);

-- PEER REVIEW (schema only — UI/flow deferred until real user volume) -----
create table if not exists public.peer_reviews (
  id uuid primary key default uuid_generate_v4(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  reviewer_user_id uuid not null references public.users(id) on delete cascade,
  vote text not null check (vote in ('approve','reject')),
  created_at timestamptz not null default now()
);

-- POINTS LEDGER ------------------------------------------------------------
create table if not exists public.points_ledger (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  submission_id uuid references public.submissions(id) on delete set null,
  delta integer not null,
  reason text not null,
  balance_after integer not null,
  created_at timestamptz not null default now()
);
create index if not exists points_ledger_user_id_idx on public.points_ledger(user_id);

-- BUYER BATCH (schema only — no export logic yet) ---------------------------
create table if not exists public.buyer_batches (
  id uuid primary key default uuid_generate_v4(),
  batch_name text not null,
  buyer_org text not null,
  submission_ids uuid[] not null default '{}',
  export_format text not null default 'raw',
  exported_at timestamptz,
  status text not null default 'draft' check (status in ('draft','sent'))
);

-- Row Level Security -------------------------------------------------------
alter table public.users enable row level security;
alter table public.quests enable row level security;
alter table public.submissions enable row level security;
alter table public.peer_reviews enable row level security;
alter table public.points_ledger enable row level security;
alter table public.buyer_batches enable row level security;
alter table public.identifications enable row level security;

-- Quests are readable by anyone with an anon session (public quest feed).
create policy quests_read_all on public.quests for select using (true);

-- A user can read/write only their own rows. Assumes auth.uid() maps 1:1
-- to a row in public.users (set that up via a trigger on auth signup, or
-- adapt to your actual anon/device-auth approach).
create policy users_self_read on public.users for select using (auth.uid() = id);
create policy users_self_update on public.users for update using (auth.uid() = id);

create policy submissions_self_rw on public.submissions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy points_ledger_self_read on public.points_ledger
  for select using (auth.uid() = user_id);

create policy identifications_self_rw on public.identifications
  for all using (auth.uid() = identifying_user_id) with check (auth.uid() = identifying_user_id);

-- buyer_batches and peer_reviews: no public policies yet — founder/service-role
-- access only until those flows are actually built.

-- Atomic points award ------------------------------------------------------
-- Plain client-side read-balance/write-balance has a race condition if two
-- submissions from the same user resolve close together. This does the
-- balance update and ledger insert in one statement's transaction, and
-- checks p_user_id against auth.uid() so a client can only ever award points
-- to itself even though the function runs as security definer.
create or replace function public.award_points(
  p_user_id uuid,
  p_submission_id uuid,
  p_delta integer,
  p_reason text
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  if p_user_id <> auth.uid() then
    raise exception 'award_points: p_user_id must match auth.uid()';
  end if;

  update public.users set points_balance = points_balance + p_delta
    where id = p_user_id
    returning points_balance into new_balance;

  insert into public.points_ledger (user_id, submission_id, delta, reason, balance_after)
    values (p_user_id, p_submission_id, p_delta, p_reason, new_balance);

  return new_balance;
end;
$$;

grant execute on function public.award_points(uuid, uuid, integer, text) to authenticated;

-- Storage: blurred-submission media only, one folder per user (path prefix
-- = auth.uid()), never public — raw captures never touch Storage at all,
-- see src/lib/blurPipeline.ts.
insert into storage.buckets (id, name, public) values ('submissions', 'submissions', false)
  on conflict (id) do nothing;

drop policy if exists submissions_owner_insert on storage.objects;
create policy submissions_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists submissions_owner_read on storage.objects;
create policy submissions_owner_read on storage.objects
  for select to authenticated
  using (bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text);
