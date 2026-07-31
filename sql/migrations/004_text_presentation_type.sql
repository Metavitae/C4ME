-- 004: text_presentation_type on quests (Story Direction v54)
-- Run in the Supabase SQL editor against the live project, AFTER
-- 002_quest_content_and_identification.sql and seed_canon_quests.sql —
-- the backfill below matches rows by their exact seeded title.
--
-- Governs which DIALOGUE_BALLOONS asset (if any) replaces the default
-- narration/dialogue rendering for a given quest row, per "C4ME — Quest Row
-- Text-Presentation Classification (v1, Jul 30 2026)". 'dialogue_standard'
-- is the fallback value — for Detective/Romance it renders as the uniform
-- narration box, for Adventure it resolves to Priya's oval or Clipboard's
-- hexagon by speaker (no separate enum value needed for the hexagon case).
-- See src/content/textContainers.ts for the render-side resolver.

alter table public.quests
  add column text_presentation_type text
    check (text_presentation_type in (
      'dialogue_standard',
      'dialogue_thought',
      'dialogue_instability',
      'dialogue_whispered',
      'dialogue_realization',
      'intimate'
    ));

-- DETECTIVE (12 rows: Robert x4, Sentinel x4, Voss x4) ----------------------
update public.quests set text_presentation_type = 'dialogue_standard'
  where title in (
    'First Contact With the Pattern',
    'The Grievance, Named',
    'Cross-Examine: Voss''s File'
  );
update public.quests set text_presentation_type = 'dialogue_thought'
  where title = 'The Restaurant';
update public.quests set text_presentation_type = 'dialogue_standard'
  where title in (
    'The First Disorientation',
    'Reading Without Understanding',
    'Cross-Examine: The Contradiction'
  );
update public.quests set text_presentation_type = 'dialogue_instability'
  where title = 'The Restaurant, Witnessed';
update public.quests set text_presentation_type = 'dialogue_standard'
  where title in (
    'Solo Fieldwork, Before Robert',
    'What They Say About Sentinel',
    'Identification: What Robert Assumed'
  );
update public.quests set text_presentation_type = 'dialogue_whispered'
  where title = 'The File That Doesn''t Close';

-- ADVENTURE (8 rows: Priya x4, Clipboard x4) --------------------------------
update public.quests set text_presentation_type = 'dialogue_standard'
  where title in (
    'The Pattern in the Noise',
    'The Guard''s Tip',
    'The Field, Again'
  );
update public.quests set text_presentation_type = 'dialogue_realization'
  where title = 'Identification: What the Cameraman Missed';
update public.quests set text_presentation_type = 'dialogue_standard'
  where title in (
    'A Term I Do Not Have',
    'Something Repaired, Not Replaced',
    'Identification: What Priya Didn''t Log',
    'Traces, Not Contact'
  );

-- ROMANCE (2 quest rows — the director's other two tasks are archival story
-- assets, not quest rows; see seed_canon_quests.sql header) -----------------
update public.quests set text_presentation_type = 'intimate'
  where title = 'New Life: The One That''s Actually Here Now';
update public.quests set text_presentation_type = 'dialogue_standard'
  where title = 'What You Couldn''t Find, I Will';

-- Every quest row going forward must set this explicitly — no default,
-- matching the drop-default convention in 002. Fails loudly (rather than
-- silently) if any of the 22 rows above didn't match a title exactly.
alter table public.quests
  alter column text_presentation_type set not null;
