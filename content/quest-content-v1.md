# C4ME — Quest Content v1 (Jul 22, 2026)

Design principle: every quest is written in-narrative first, so it reads
like part of the game, not a data-collection instruction — but the actual
capture_type/target_hint underneath is chosen because that kind of
image/sound is genuinely valuable training data (varied lighting, materials,
clutter, everyday human environments — the stuff robotics/AI models are
thinnest on, not staged studio shots).

Each entry: Title / in-narrative flavor / what to actually capture / type /
suggested points / why it's real training-data value.

---

## Detective

**"The Wrong Reflection"**
*Flavor:* A witness swears the mirror in the hallway showed something that
wasn't there. Photograph any mirror or reflective surface, catching what's
actually in the reflection.
- Capture: photo · Target: mirror/reflective surface + reflected scene
- 15 pts
- Value: reflective-surface imagery is a known weak spot for object
  detection (mirrors confuse "what's really there" for a model).

**"Evidence in the Clutter"**
*Flavor:* The suspect's desk was never cleaned before they vanished. Find a
genuinely cluttered surface — desk, counter, junk drawer — and document it
as found.
- Capture: photo · Target: cluttered/multi-object surface
- 20 pts
- Value: exactly the "crowded scene" case robotics vision struggles with —
  directly useful, and honestly extra useful to flag for manual review
  given the known grounding weakness.

**"The Sound Before the Silence"**
*Flavor:* Something happened in this room minutes before you arrived.
Record 15 seconds of the ambient sound of any indoor space you're in right
now — no talking, just the room.
- Capture: audio_ambient · Target: any indoor ambient soundscape
- 10 pts
- Value: ambient acoustic data (HVAC hum, traffic bleed, footsteps) is
  scarce compared to speech datasets.

**"Worn at the Edges"**
*Flavor:* Every object tells you how it's been used. Photograph something
visibly worn — a door handle, a stair edge, a well-used tool.
- Capture: photo · Target: object showing wear/use patterns
- 15 pts
- Value: wear-pattern imagery helps manipulation-robotics models learn how
  materials degrade with real use, not factory-fresh condition.

---

## Adventure

**"Uncharted Ground"**
*Flavor:* Map the terrain nobody's bothered to record. Photograph the
ground surface of somewhere you're standing — pavement, grass, gravel,
whatever's underfoot.
- Capture: photo · Target: ground/floor surface texture
- 10 pts
- Value: terrain/surface data is core training material for legged and
  wheeled robot navigation.

**"The Passage Between"**
*Flavor:* Every good adventurer knows the interesting stuff happens in the
doorways and thresholds. Photograph any doorway, gate, or passage from a
few steps back, showing the transition between the two spaces.
- Capture: photo · Target: doorway/threshold with both spaces visible
- 15 pts
- Value: indoor-outdoor and room-to-room transition data is thin in most
  public datasets, and matters a lot for navigation.

**"Field Report: The Sky Above"**
*Flavor:* Log the conditions before you move on. Photograph the sky
directly above you, wherever you are.
- Capture: photo · Target: sky/lighting conditions
- 10 pts
- Value: lighting-condition diversity (overcast, harsh sun, dusk) is one of
  the cheapest, most valuable things to have lots of variety in.

**"Voice of the Wild"**
*Flavor:* Record what this place sounds like when nobody's performing for
the microphone. 15 seconds of outdoor ambient sound.
- Capture: audio_ambient · Target: outdoor ambient soundscape
- 10 pts
- Value: same acoustic-scarcity logic as the indoor version, outdoor
  variant (wind, traffic, birds, distant activity).

---

## Romance

**"A Detail Worth Noticing"**
*Flavor:* Real attention means seeing what everyone else walks past.
Photograph one small object on a table or shelf near you that you'd
normally never look at twice.
- Capture: photo · Target: small everyday object, close-up
- 10 pts
- Value: close-up, well-lit everyday-object imagery is exactly the
  bread-and-butter object-recognition data buyers want in volume.

**"Where You Left Things"**
*Flavor:* Someone's whole day is written in how they leave a room.
Photograph any room exactly as it currently sits — unstaged, whatever
state it's actually in.
- Capture: photo · Target: lived-in indoor room, natural state
- 15 pts
- Value: "real, lived-in" indoor scenes (versus staged photos) are
  underrepresented and valuable for home-robotics training.

**"The Warmth of a Place"**
*Flavor:* Some rooms just feel like somewhere good happened. A slow 5-second
video pan across any space that feels warm or comfortable to you.
- Capture: video · Target: slow pan across an indoor space
- 20 pts
- Value: short video pans give multi-angle spatial data from a single
  capture, more valuable per-submission than a still photo.

**"A Quiet Moment, Recorded"**
*Flavor:* Not every memory needs a picture. Capture 15 seconds of the sound
of wherever feels calm to you right now.
- Capture: audio_ambient · Target: calm ambient soundscape, any setting
- 10 pts
- Value: same ambient-audio value as the other skins' versions — kept
  consistent across all three so the underlying data pipeline stays simple
  even though the flavor text differs.

---

## Notes for whoever builds the next batch
- Keep the 1:1 ratio of "in-story reason" to "real capture instruction" —
  every quest above translates cleanly to a target_hint a vision-check
  model can actually evaluate. Avoid flavor text so abstract the model has
  nothing concrete to check against.
- The three "ambient sound" quests are intentionally near-identical in
  substance across skins — this is fine and expected; narrative variety
  doesn't need to create data-pipeline variety.
- Crowded-scene quests ("Evidence in the Clutter") should be expected to
  route to flagged_for_review often, by design — that's not a bug in the
  vision-check, it's the known grounding limitation working as intended.
