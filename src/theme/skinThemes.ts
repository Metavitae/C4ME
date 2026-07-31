import { Platform } from "react-native";
import type { NarrativeSkin } from "../types/models";

export interface SkinTheme {
  background: string;
  cardBackground: string;
  cardBorderWidth: number;
  cardBorderColor: string;
  cardBorderRadius: number;
  textColor: string;
  accentColor: string;
  // Second palette color from the moodboard, for stripe/glow/secondary-accent
  // use — not called for explicitly in the token spec but the three
  // moodboards each name 4 colors, so this keeps the unused one addressable.
  secondaryAccentColor: string;
  headerFontFamily?: string;
  headerFontWeight: "700" | "800" | "900";
  headerFontStyle?: "normal" | "italic";
  headerLetterSpacing: number;
}

// No custom fonts are bundled (no expo-font dependency, no app.json font
// plugin, no fonts/ asset folder) — Detective and Adventure approximate
// their "condensed"/"dynamic" header feel with System weight + letter
// spacing. Romance is the one skin that gets an actual typeface swap for
// free, since iOS/Android both ship a serif system font.
export const SKIN_THEMES: Record<NarrativeSkin, SkinTheme> = {
  detective: {
    background: "#EDEAE3",
    cardBackground: "#EDEAE3",
    cardBorderWidth: 2,
    cardBorderColor: "#111111",
    cardBorderRadius: 0,
    textColor: "#3A3D42",
    accentColor: "#B5502D",
    secondaryAccentColor: "#1F2A44",
    headerFontWeight: "800",
    headerLetterSpacing: -0.5,
  },
  adventure: {
    background: "#3D1F6E",
    cardBackground: "#1565E8",
    cardBorderWidth: 2,
    cardBorderColor: "#FFD400",
    cardBorderRadius: 18,
    textColor: "#F5F3FF",
    accentColor: "#E8177D",
    secondaryAccentColor: "#FFD400",
    headerFontWeight: "800",
    headerFontStyle: "italic",
    headerLetterSpacing: 0.5,
  },
  romance: {
    background: "#D8C4A8",
    cardBackground: "#F2E8D8",
    cardBorderWidth: 1,
    cardBorderColor: "#2B231C",
    cardBorderRadius: 20,
    textColor: "#2B231C",
    accentColor: "#C68B3C",
    secondaryAccentColor: "#7A9CB8",
    headerFontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
    headerFontWeight: "700",
    headerLetterSpacing: 0,
  },
};

// Used before a narrative_skin_pref exists (pre-selection onboarding) and as
// a safe default while a themed screen's data is still loading.
export const NEUTRAL_THEME: SkinTheme = {
  background: "#FFFFFF",
  cardBackground: "#FFFFFF",
  cardBorderWidth: 1,
  cardBorderColor: "#DDDDDD",
  cardBorderRadius: 12,
  textColor: "#111111",
  accentColor: "#111111",
  secondaryAccentColor: "#666666",
  headerFontWeight: "700",
  headerLetterSpacing: 0,
};

export function getSkinTheme(skin: NarrativeSkin | null | undefined): SkinTheme {
  return skin ? SKIN_THEMES[skin] : NEUTRAL_THEME;
}
