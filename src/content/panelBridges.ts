import type { NarrativeSkin } from "../types/models";

// Story Direction v71/v76 — Living Page redesign, same-row panel bridging.
// "C4ME — Living Page Panel Compositions v2" proposed 7 pairings (2
// Detective, 3 Adventure, 2 Romance); only 4 could be matched to real
// content that actually exists today (checked against live quest titles,
// archivalBeats.ts, and the canon quest-content file) — the other 3
// ("First contact" light-column, the porch/wine-bottle near-miss scene,
// Romance's Nina-naming scene) reference beats that don't correspond to
// any built quest, archival beat, or canon quest-content entry. Building
// bridges for those would mean guessing which panels they mean, which
// risks visibly wrong pairings — flagged back instead of guessed.
//
// Each bridge names its two members by matcher (quest title substring, or
// an archivalBeats id) rather than a hardcoded UUID, since quest ids are
// DB-generated and titles are the stable, human-legible identity here.
export type BridgeVisual = "flower" | "tornPhoto" | "annotationMark" | "tornToClean";

export interface BridgeMember {
  // Matches a live `quests` row by EXACT title — substring matching was
  // tried first and dropped: "The Restaurant" is itself a substring of
  // "The Restaurant, Witnessed", which would have let the flower bridge's
  // left slot non-deterministically grab either quest depending on queue
  // order. Exact strings only, verified against the live DB.
  questTitle?: string;
  // Matches an ARCHIVAL_BEATS entry by id (see archivalBeats.ts).
  beatId?: string;
}

export interface PanelBridge {
  id: string;
  visual: BridgeVisual;
  left: BridgeMember;
  right: BridgeMember;
}

export const PANEL_BRIDGES: Partial<Record<NarrativeSkin, PanelBridge[]>> = {
  detective: [
    {
      // Robert notices the flower privately; Sentinel watches the same
      // dinner through the restaurant's cameras — same scene, two POVs,
      // confirmed by title ("The Restaurant" / "The Restaurant, Witnessed").
      id: "detective-restaurant-flower",
      visual: "flower",
      left: { questTitle: "The Restaurant" }, // Robert's, not "Witnessed"
      right: { questTitle: "The Restaurant, Witnessed" },
    },
    {
      // Each investigating the other without knowing the other is doing
      // the same — Robert's Cross-Examine of Voss's file, and Voss's own
      // identification task reviewing Robert.
      id: "detective-voss-robert-files",
      visual: "tornPhoto",
      left: { questTitle: "Cross-Examine: Voss's File" },
      right: { questTitle: "Identification: What Robert Assumed" },
    },
  ],
  adventure: [
    {
      // Priya reviews the cameraman's submission; Clipboard reviews
      // Priya's — the two Adventure identification quests, confirmed live.
      id: "adventure-reciprocal-identification",
      visual: "annotationMark",
      left: { questTitle: "Identification: What the Cameraman Missed" },
      right: { questTitle: "Identification: What Priya Didn't Log" },
    },
  ],
  romance: [
    {
      // The director's archival grief (a pre-written story asset, not a
      // quest row) paired against the present-day "New Life" quest — old
      // grief fraying into something intentional and current.
      id: "romance-archive-vs-present",
      visual: "tornToClean",
      left: { beatId: "director-archival-1" },
      right: { questTitle: "New Life: The One That's Actually Here Now" },
    },
  ],
};
