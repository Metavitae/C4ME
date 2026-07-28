# C4ME — MVP Capture Flow (scaffold)

Repo: [github.com/Metavitae/C4ME](https://github.com/Metavitae/C4ME) (private)

This is the first real code for C4ME — not the pitch-demo prototype
(`c4me-prototype.jsx`, still scripted/no backend). Built Jul 22, 2026,
matches "C4ME - Direct Instructions for CC.md" in the project's Drive Log.

## What's here
- Full Expo + TypeScript project structure, 6 screens wired end to end via
  React Navigation: Onboarding → Quest Feed → Capture → Review & Blur →
  Submission Result → Profile.
- `src/types/models.ts` — the 6-entity data model (User, Quest, Submission,
  PeerReview, PointsLedger, BuyerBatch) as TypeScript interfaces, mirroring
  the intended Postgres schema.
- `src/lib/supabaseClient.ts` — Supabase client, reads keys from env.
- `src/lib/aiRouter.ts` — hard-coded allowlist (OpenRouter + Cloudflare
  Workers AI only) and the confidence-threshold logic that keeps crowded/
  ambiguous scenes out of auto-approval.
- `src/lib/blurPipeline.ts` — the on-device blur contract. **Not implemented
  yet** — this is the one piece that should not be skipped or faked, since
  it's the actual privacy/legal safeguard.

## What's stubbed, on purpose
All 6 screens are wired to the live Supabase project as of 2026-07-23:
anonymous device auth, real quest feed (filtered by `narrative_skin_pref`),
real upload + vision-check + submission insert + atomic points award via a
new `award_points()` RPC, and a real profile/points-ledger view. Every
submission's `played_as` is hardcoded to `"protagonist"` for now — there's
no character-select UI yet, since quest content (which would drive that)
is explicitly out of scope for this pass.

`runVisionCheck()` (2026-07-23) — implemented for real, moved server-side,
and verified with a real end-to-end call. The provider-calling logic
(OpenRouter first, Cloudflare Workers AI fallback, the hard-coded allowlist)
lives in `supabase/functions/vision-check/index.ts`, deployed to the live
project. `src/lib/aiRouter.ts` is a thin client wrapper that calls that Edge
Function via `supabase.functions.invoke()` — it holds no secrets and makes
no outbound calls to OpenRouter/Cloudflare directly. This move happened
because Expo only bundles `EXPO_PUBLIC_`-prefixed env vars into the client,
so the original direct-call version would never have picked up
`OPENROUTER_API_KEY` etc. at runtime — and even if it had, shipping those
secrets inside a decompileable app bundle was a real exposure.

Model note: the original `google/gemini-flash-1.5` slug is gone from
OpenRouter (404). Its apparent successor, `google/gemini-2.5-flash`, is a
paid model (402 without credits). Currently pinned to
`nvidia/nemotron-nano-12b-v2-vl:free`, confirmed working with a real call —
`google/gemma-4-31b-it:free` is a reasonable alternate if this one ever
gets upstream-rate-limited (that's what knocked it out during testing).
`OPENROUTER_API_KEY` is set as a Supabase secret on the live project.
Cloudflare Workers AI credentials are still unset — untested fallback path.

`blurAndStripMedia()` (2026-07-23) — implemented for real: ML Kit face
detection (`@react-native-ml-kit/face-detection`) finds face boxes in the
captured photo, `@shopify/react-native-skia` redraws the image through a
Gaussian blur clipped to each padded face box onto an offscreen surface,
and the result is re-encoded fresh (which also strips EXIF/GPS as a side
effect of not carrying source metadata into the new file). Photo-only —
video/audio_ambient quests still need their own pipeline. **Untested on a
real device** — both dependencies are native modules requiring a custom
dev client build (`npx expo prebuild`), not Expo Go, and no device was
available to verify this actually runs correctly. Verify before trusting
it in production.

This was a deliberate scope cut to get the full flow and data model right
first, rather than half-wiring one screen's backend while the rest stay
unstructured.

## Running it
```bash
npm install
cp .env.example .env   # fill in Supabase URL/anon key once that project exists
npx expo start
```
Needs a physical device or simulator with camera/location — Expo Go works
for everything except the on-device blur step once that's implemented (that
part will likely need a dev client build, not Expo Go, once it's real).

## Known constraints carried over from the project's own known-issues log
- Only OpenRouter and Cloudflare Workers AI are ToS-confirmed for this
  commercial use — don't add another provider without re-checking.
- Raw/unblurred media must never leave the device — no server-side blur.
- Don't auto-approve a submission on a single AI vision-check pass in a
  crowded/busy scene — route low-confidence or ambiguous results to
  `flagged_for_review` instead (see `resolveSubmissionStatus()`).
- Real API secrets go in `.env` only, never in a Drive-synced doc.

## Next steps (in order)
1. ~~Stand up the actual Supabase project, run the schema from `models.ts`.~~ Done.
2. ~~Implement `blurAndStripMedia()` for real.~~ Done, but **unverified on
   a real device** — do that before trusting it.
3. ~~Get a working `aiRouter.ts`, implement `runVisionCheck()`.~~ Done —
   moved server-side to a Supabase Edge Function, verified with a real call.
4. ~~Wire the Supabase calls in each screen.~~ Done 2026-07-23.
5. Real device test: camera, mic, GPS permissions, blur/face-detection, and
   the full capture → submit loop end to end — needs a dev client build
   (`npx expo prebuild`), not Expo Go, since native modules are involved.
   Nothing in this codebase has been run on an actual device yet.
6. Build a character-select UI once quest content exists, and stop
   hardcoding `played_as: "protagonist"` on every submission.
