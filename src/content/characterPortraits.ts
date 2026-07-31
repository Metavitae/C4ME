import type { ImageSourcePropType } from "react-native";
import type { GenderVariantPref } from "../types/models";

// Keyed by the exact `speaker` string used in quest rows / archival beats,
// for the two characters with a single unconditional design. Everyone with
// a gendered variant (Robert/Priya/Voss/the director) goes through
// resolveSpeakerDisplay below instead, now that gender_variant_pref exists
// to pick between them (v58) — see "C4ME - Log - v41-45 handled..." in
// Drive for the full original portrait-upload mapping.
export const CHARACTER_PORTRAITS: Partial<Record<string, ImageSourcePropType>> = {
  Sentinel: require("../../assets/characters/sentinel.jpg"),
  Clipboard: require("../../assets/characters/clipboard.jpg"),
};

// Story Direction v58: the five variant portraits confirmed from the
// original v43 upload batch (never removed, just unwired until the toggle
// existed to pick between them).
const MARIANA = require("../../assets/characters/mariana.jpg");
const EMMA_VOSS = require("../../assets/characters/emma-voss.jpg");
const PAUL_VOSS = require("../../assets/characters/paul-voss.jpg");
const ARAV_ANAND = require("../../assets/characters/arav-anand.jpg");
const NOA_SAPOLSKY = require("../../assets/characters/noa-sapolsky.jpg");

export interface SpeakerDisplay {
  displayName: string;
  portrait?: ImageSourcePropType;
}

// Resolves what SpeakerTag should actually show for a given DB `speaker`
// value under the player's gender_variant_pref. Kept separate from the
// `speaker` column itself — that column stays the stable identity used for
// game logic (resolveTextContainer's Clipboard check, cross-references,
// etc.); this is purely a display-layer swap.
//
// Voss is the one asymmetric case: her NAME never changes (locked
// surname-only rule), but her PORTRAIT still swaps Emma<->Paul on the same
// toggle, since both images already exist and there's no reason to leave
// one unused. Robert/Priya/the director swap both name and portrait
// together. Clipboard and Sentinel are untouched — never swapped.
export function resolveSpeakerDisplay(speaker: string, pref: GenderVariantPref): SpeakerDisplay {
  const variant = pref === "variant";
  switch (speaker) {
    case "Robert":
      return variant ? { displayName: "Mariana", portrait: MARIANA } : { displayName: "Robert" };
    case "Priya":
      return variant ? { displayName: "Arav Anand", portrait: ARAV_ANAND } : { displayName: "Priya" };
    case "the director":
      return variant
        ? { displayName: "Noa Sapolsky", portrait: NOA_SAPOLSKY }
        : { displayName: "the director" };
    case "Voss":
      return { displayName: "Voss", portrait: variant ? PAUL_VOSS : EMMA_VOSS };
    default:
      return { displayName: speaker, portrait: CHARACTER_PORTRAITS[speaker] };
  }
}
