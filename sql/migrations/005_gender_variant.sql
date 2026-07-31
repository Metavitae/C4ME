-- 005: gender-variant onboarding + quest-task content (Story Direction v52/v53)
-- Run in the Supabase SQL editor against the live project, AFTER
-- seed_canon_quests.sql. Phase 1A: single global gender_variant_pref on
-- users. Phase 1B: variant_text on quests, storing ONLY the fields that
-- actually differ from the default columns (title/description/
-- after_submit_text) — most rows need no override at all (Sentinel never
-- swaps; several rows are pure first-person "Need" quotes with no
-- third-person pronoun, so their description is identical either way).
-- See src/lib/genderVariant.ts for the render-side resolver.

alter table public.users
  add column gender_variant_pref text not null default 'default'
    check (gender_variant_pref in ('default', 'variant'));
alter table public.users
  alter column gender_variant_pref drop default;

alter table public.quests
  add column variant_text jsonb;

-- DETECTIVE — Robert -> Mariana Coleridge -----------------------------------
update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Whatever it was — a self-checkout, a transit machine, a support chatbot — Mariana timestamps it and adds it to a growing set. The specific system doesn''t matter. What matters is that it''s everywhere, and it''s always the same shape: a real situation, forced into a pre-set option. She doesn''t send it anywhere yet. Just a record, for herself, that the thing she suspects is real.'
) where title = 'First Contact With the Pattern';

update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Whatever it was — a checkout lane, an info desk, a support line — Mariana notes it isn''t really about which one anyone picks. It''s that someone, in some place, decided the human-shaped door stays open next to the machine, even after the automated version was built and paid for. She starts a second log: not systems failing, but the fact that the option to ask a person keeps getting left in place, deliberately. She doesn''t know yet which log matters more.'
) where title = 'The Grievance, Named';

-- Task 3: description patched per v53 Patch 4 (Voss''s pronoun she->he).
-- after_submit_text patched per v58 Fix 1 — closes the residual
-- inconsistency flagged after v52/v53 shipped: Voss's pronoun now follows
-- the same global toggle here too ("Her frame"->"His frame", "She was
-- documenting"->"He was documenting"). Mariana's own pronouns in this same
-- paragraph ("she'd have preferred", "Her own frame") are unchanged — they
-- refer to Mariana, not Voss.
update public.quests set variant_text = jsonb_build_object(
  'description', 'Voss handed me a surveillance photo of myself today — handing it over himself is the interesting part, nobody building a case does that. I want to see the same kind of place again, on my own terms, before I decide what kind of adversary he is. If he is one.',
  'after_submit_text', 'Same kind of place, different day. His frame caught Mariana mid-argument with a machine — undignified, human, exactly the moment she''d have preferred nobody saw. Her own frame, today, catches nothing dramatic. Just an ordinary corner, wherever it happens to be. A small realization follows anyway: Voss wasn''t building evidence against her. He was documenting the same phenomenon Mariana has been logging, from the other side, the whole time.'
) where title = 'Cross-Examine: Voss''s File';

update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Whatever it was — a plant on the table, a pattern in the wood grain, the arrangement of cutlery, doesn''t matter which — Voss follows her eyeline, sees exactly what she''s looking at, and doesn''t say anything clever about it, which is its own kind of answer. Somewhere in the building''s ordinary systems, something is watching this exact moment for the first time with something like understanding, though it doesn''t have a word for that yet. Mariana only knows the argument she''s been having with the world for twenty-six years has just acquired its first real counter-example, sitting across the table, holding a fork.'
) where title = 'The Restaurant';

-- DETECTIVE — Voss (surname unchanged either way) -> pronoun she/her -> he/him
update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Voss logs it under his own name, no case number attached yet. "That''s the difference," he notes, "between doing the job and being told to."'
) where title = 'Solo Fieldwork, Before Robert';

update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Voss doesn''t argue the point out loud. "I''m not collecting this to win an argument," he writes. "I''m collecting it because I already know the answer, and I like having the file anyway."'
) where title = 'What They Say About Sentinel';

-- Task 3: title + description patched per v53 Patch 3 (Robert -> Mariana,
-- since this task's own POV is Voss reviewing ROBERT's submission).
update public.quests set variant_text = jsonb_build_object(
  'title', 'Identification: What Mariana Assumed',
  'description', 'Mariana''s good. She''s also fast, which means she sometimes moves past something before she''s actually finished with it. I''d like to look at one of her submissions and find what she assumed rather than confirmed.',
  'after_submit_text', 'Voss doesn''t flag this as a mistake. "Assumptions aren''t the problem," he notes. "Not going back to check them is. I''m going back. That''s the whole job."'
) where title = 'Identification: What Robert Assumed';

update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Voss files it next to his own. No dramatic reveal — just two loose threads, side by side, neither one apologizing for still being there.'
) where title = 'The File That Doesn''t Close';

-- ADVENTURE — Priya -> Arav Anand --------------------------------------------
update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Arav doesn''t say it''s the same rhythm. He says it''s the same kind of rhythm — which, he notes, might be a more interesting finding than a match would have been.'
) where title = 'The Pattern in the Noise';

-- Task 2: description patched per v53 Patch 1 (Gary -> Norma, since the
-- global toggle flips Gary too). after_submit_text is the original
-- Arav-variant text, untouched by that patch.
update public.quests set variant_text = jsonb_build_object(
  'description', 'Norma mentioned something in passing — she wasn''t trying to be useful, which is usually when she is. She said the machines near her post all say the same thing to everyone, no matter what they actually need. I don''t have to catch one failing. I just want an example of the kind of machine she means.',
  'after_submit_text', 'Arav studies it a long moment. "It''s not malfunctioning," he says finally. "It''s doing exactly what it was built to do — the same answer, for everyone, regardless of the question. That''s the part that''s stuck."'
) where title = 'The Guard''s Tip';

update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Whatever detail he names, Arav is careful not to call it a clue. "I''m not saying it means something," he says. "I''m saying you didn''t see it, and I did. That''s all observation ever really claims."'
) where title = 'Identification: What the Cameraman Missed';

update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', 'Arav doesn''t get his contact tonight either — this is the fourth near-miss, not the last. But he logs the visit anyway, unbothered, already planning to come back. Whatever he''s waiting for hasn''t arrived. He''s decided that isn''t a reason to stop looking.'
) where title = 'The Field, Again';

-- ADVENTURE — Clipboard (never swaps itself; Task 4 mentions Gary) ----------
-- Per v53 Patch 2: only the Gary->Norma mention needs a variant, the rest
-- of the row (Your Task text, after_submit_text) is unaffected.
update public.quests set variant_text = jsonb_build_object(
  'description', 'There is a disturbance in the field near Norma''s post — compressed ground, a pattern in the grass, nothing more. I was not present for whatever caused it. I would like a record of the traces regardless. Absence of contact is not absence of evidence.'
) where title = 'Traces, Not Contact';

-- ROMANCE — the director -> Noa Sapolsky -------------------------------------
-- Task 3: description is identical either way (no third-person pronoun in
-- the quote); only the after_submit_text pronoun differs.
update public.quests set variant_text = jsonb_build_object(
  'after_submit_text', '"That''s the difference," she says, "between archive and now. Now doesn''t cost anything to send. It''s just true." She sounds, for the first time in this exchange, unguarded rather than brave.'
) where title = 'New Life: The One That''s Actually Here Now';

-- Task 4 ("What You Couldn't Find, I Will") and all 4 Sentinel rows need NO
-- variant_text at all — verified by diffing the variant-doc text against
-- the canon seed line by line: Task 4 is identical in both versions (no
-- gendered reference at all), and Sentinel never swaps. Left NULL
-- deliberately, not omitted by oversight.
