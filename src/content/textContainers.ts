import type { ImageSourcePropType } from "react-native";
import type { NarrativeSkin, TextPresentationType } from "../types/models";

export interface TextContainerSet {
  narration?: ImageSourcePropType;
  // Romance-only, per the real spec: "torn/folded paper fragment for
  // literal letter content" and "wavy hand-drawn-edge box for especially
  // intimate/vulnerable moments." Neither is skin-uniform like `narration`
  // — they're deliberately separate containers for specific content, not a
  // second general-purpose box.
  letter?: ImageSourcePropType;
  intimate?: ImageSourcePropType;
}

// Story Direction v48: all current quest flavor text (Robert's Need,
// Voss's Log, etc.) is treated uniformly as narration — there's no field
// distinguishing narration/dialogue/monologue/whispered per quest row, and
// retagging content for that is a real future task, not something to
// guess at now. So each skin needs exactly ONE narration/caption box.
//
// Detective's asset is a crop of the confirmed reference image
// (`...caption box with sharp corners AND a blank oval speech balloon`,
// concept #8 in the disambiguation) — that file was a combo reference
// sheet showing two shapes stacked, not a standalone asset, so the
// top (caption-box) portion was isolated with a straight rectangular crop
// (no new art generated, no content altered).
//
// Adventure's narration box: the first generation round (loud radiating
// speed-lines, 3 color variants) was superseded once the founder generated
// a dedicated, cleaner asset (a plain rectangle with a small folded-
// paper/tape corner detail, isolated on white, no cropping needed) — that's
// the one wired here now.
//
// Romance's `letter` and `intimate` assets (Story Direction v50) both came
// back already isolated on white, no cropping needed.
export const TEXT_CONTAINERS: Partial<Record<NarrativeSkin, TextContainerSet>> = {
  detective: {
    narration: require("../../assets/text-templates/detective-caption-box.jpg"),
  },
  adventure: {
    narration: require("../../assets/text-templates/adventure-caption-box.jpg"),
  },
  romance: {
    narration: require("../../assets/text-templates/romance-caption-box.jpg"),
    letter: require("../../assets/text-templates/romance-letter-fragment.jpg"),
    intimate: require("../../assets/text-templates/romance-intimate-box.jpg"),
  },
};

export interface DialogueBalloonAsset {
  image: ImageSourcePropType;
  isPlaceholder?: boolean;
  note: string;
}

export interface DialogueBalloonSet {
  everydayOval?: DialogueBalloonAsset;
  clipboardHexagon?: DialogueBalloonAsset;
  sentinelInstability?: DialogueBalloonAsset;
  whispered?: DialogueBalloonAsset;
  thoughtBubble?: DialogueBalloonAsset;
}

// Story Direction v51: catalog these now rather than leave them missing,
// even though nothing renders them yet — there is still no per-quest field
// marking narration vs. dialogue vs. monologue vs. whispered vs.
// instability (the gap flagged repeatedly above), so applying these to
// specific quest rows would mean guessing per row. That's a separate,
// still-unresolved decision; this catalog just makes sure the ASSET side
// isn't the blocker once it's made.
export const DIALOGUE_BALLOONS: Partial<Record<NarrativeSkin, DialogueBalloonSet>> = {
  adventure: {
    everydayOval: {
      image: require("../../assets/text-templates/adventure-oval-balloon.jpg"),
      note: "Confirmed everyday-dialogue balloon. Per v51, also doubles for Priya's realization moments — same image, rendered with a thicker border / brighter accent as the 'visual intensifier' for that use rather than a second asset.",
    },
    clipboardHexagon: {
      image: require("../../assets/text-templates/adventure-clipboard-hex.jpg"),
      note: "Best-effort crop — a clean straight-line crop wasn't possible (radiating lines touch the hexagon at every vertex), so some line residue remains at the edges. Founder-approved tradeoff (v51): imperfect over unwired.",
    },
  },
  detective: {
    // Robert's standard-dialogue oval (v57) — generated to spec: standard
    // rounded oval, small pointed tail, bold clean outline, isolated on
    // white. Fills the last confirmed Detective gap from v54's report.
    everydayOval: {
      image: require("../../assets/text-templates/detective-robert-oval-balloon.jpg"),
      note: "Robert's standard-dialogue balloon (v57), for his tasks 1-3.",
    },
    // Robert's internal-monologue thought bubble (v56) — confirmed match
    // for concept #7 in the Art Assets Text-Templates Disambiguation.
    // Picked over a second generated variant (file 16BnZ70TSA07dT6PiFC39idSot9LZHyoV)
    // which had a more hand-drawn/wobbly line quality that reads less
    // consistent with Detective's clean graphic style elsewhere.
    thoughtBubble: {
      image: require("../../assets/text-templates/detective-robert-thought-bubble.jpg"),
      note: "Robert's internal-monologue balloon (v56), for 'The Restaurant'.",
    },
    // Same underlying file backs both slots below — there is only one real
    // dashed/broken-outline Detective asset. It's Voss's genuine whispered
    // balloon (v54 classification); it's also standing in for Sentinel's
    // still-unmade cracked/instability art, since a broken line reads
    // closer to instability than a clean shape.
    whispered: {
      image: require("../../assets/text-templates/detective-sentinel-instability-placeholder.jpg"),
      note: "Voss's whispered/dashed balloon (v54 classification, 'The File That Doesn't Close').",
    },
    sentinelInstability: {
      image: require("../../assets/text-templates/detective-sentinel-instability-placeholder.jpg"),
      isPlaceholder: true,
      note: "No 'cracked/broken-edge' art exists yet. Standing in with Detective's dashed/broken-outline (whispered-dialogue) balloon — a broken line reads closer to instability than the clean angular normal-dialogue shape. Swap for real art once generated.",
    },
  },
};

// Story Direction v65 fix for issue #2: the balloon assets are flat JPEGs
// (no alpha channel) with IDENTICAL white/cream fill both inside the drawn
// outline and across the rest of the square canvas — so there is no
// color-keyable difference between "balloon interior" and "excess
// background" to mask automatically. Each shape below is a hand-authored
// approximation of that asset's silhouette (coordinates live in
// LivingPagePanel's BalloonClipDefs, deliberately inset slightly inside the
// drawn line so the clip always errs toward cropping interior margin rather
// than ever exposing background beyond the outline). "burst" (v69) is an
// approximate spike/star silhouette for the radiating-burst clipboard
// hexagon — a deliberate stopgap approved in place of a real alpha-channel
// re-export, flagged the same way as Sentinel's placeholder balloon:
// revisit once real art exists.
export type BalloonClipShape = "oval" | "cloud" | "burst";

export interface ResolvedTextContainer {
  image: ImageSourcePropType;
  // "Thicker border / brighter accent" per v51's realization note — the
  // oval asset is reused as-is, render-side styling carries the difference.
  intensified?: boolean;
  clipShape?: BalloonClipShape;
}

// Story Direction v54/v57: resolves which balloon replaces the default
// narration/dialogue rendering for a quest row. Detective's full 6-shape
// set is now complete (v57); Romance dialogue_standard still returns
// undefined since its narration box already IS the standard shape.
export function resolveTextContainer(
  skin: NarrativeSkin,
  speaker: string,
  type: TextPresentationType
): ResolvedTextContainer | undefined {
  if (type === "intimate") {
    const intimate = TEXT_CONTAINERS.romance?.intimate;
    return intimate ? { image: intimate } : undefined;
  }

  if (skin === "detective") {
    if (type === "dialogue_whispered") {
      const asset = DIALOGUE_BALLOONS.detective?.whispered;
      return asset ? { image: asset.image, clipShape: "oval" } : undefined;
    }
    if (type === "dialogue_instability") {
      const asset = DIALOGUE_BALLOONS.detective?.sentinelInstability;
      return asset ? { image: asset.image, clipShape: "oval" } : undefined;
    }
    if (type === "dialogue_thought") {
      const asset = DIALOGUE_BALLOONS.detective?.thoughtBubble;
      return asset ? { image: asset.image, clipShape: "cloud" } : undefined;
    }
    // dialogue_standard: Robert's oval, Sentinel's non-instability tasks,
    // and Voss's stopgap-shared-oval rows (v54 classification) all land
    // here — one shape for all three until Voss/Sentinel get dedicated art.
    const asset = DIALOGUE_BALLOONS.detective?.everydayOval;
    return asset ? { image: asset.image, clipShape: "oval" } : undefined;
  }

  if (skin === "adventure") {
    if (type === "dialogue_realization") {
      const asset = DIALOGUE_BALLOONS.adventure?.everydayOval;
      return asset ? { image: asset.image, intensified: true, clipShape: "oval" } : undefined;
    }
    // dialogue_standard is fully determined by speaker, not this field
    // (v54 point 1): Clipboard always gets its hexagon, everyone else
    // (Priya) gets the everyday oval — neither is the plain narration box.
    // "burst" (v69) — approximate spike/star stopgap, see BalloonClipShape.
    if (speaker === "Clipboard") {
      const asset = DIALOGUE_BALLOONS.adventure?.clipboardHexagon;
      return asset ? { image: asset.image, clipShape: "burst" } : undefined;
    }
    const asset = DIALOGUE_BALLOONS.adventure?.everydayOval;
    return asset ? { image: asset.image, clipShape: "oval" } : undefined;
  }

  // Romance dialogue_standard: the uniform narration box already IS the
  // "standard angled-cut-corner" shape (v54 classification) — no separate
  // asset to swap in.
  return undefined;
}
