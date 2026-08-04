import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { GenderVariantPref, NarrativeSkin } from "../types/models";
import { getSkinTheme } from "../theme/skinThemes";
import { upsertUserOnboarding } from "../lib/session";
import { errorMessage } from "../lib/errors";

type Props = NativeStackScreenProps<RootStackParamList, "GenderVariant">;

// Phase 1A (Story Direction v52): one binary pick right after skin
// selection, applying uniformly across every opposite-gender NPC in that
// skin at once (detective: Robert<->Mariana, Voss Emma<->Paul; adventure:
// Priya<->Arav; romance: director Elon<->Noa) — not a per-character choice
// within a skin, so a single two-option screen is the whole UI. The option
// labels are scoped to `narrativeSkin` (v47 fix) — this screen used to list
// every skin's cast together regardless of which skin was picked.
const OPTION_LABELS: Record<NarrativeSkin, { default: string; variant: string }> = {
  detective: { default: "Robert · Voss", variant: "Mariana · Voss" },
  adventure: { default: "Priya", variant: "Arav" },
  romance: { default: "The Director", variant: "Noa" },
};

export default function GenderVariantScreen({ navigation, route }: Props) {
  const { narrativeSkin } = route.params;
  const theme = getSkinTheme(narrativeSkin);
  const [pending, setPending] = useState<GenderVariantPref | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (pref: GenderVariantPref) => {
    if (pending) return;
    setPending(pref);
    setError(null);
    try {
      await upsertUserOnboarding(narrativeSkin, pref);
      navigation.replace("Loading", { narrativeSkin, next: "QuestFeed" });
    } catch (e) {
      setError(errorMessage(e));
      setPending(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text
        style={[
          styles.title,
          {
            color: theme.textColor,
            fontFamily: theme.headerFontFamily,
            fontWeight: theme.headerFontWeight,
            fontStyle: theme.headerFontStyle ?? "normal",
            letterSpacing: theme.headerLetterSpacing,
          },
        ]}
      >
        Who's telling this story?
      </Text>
      <Text style={[styles.subtitle, { color: theme.textColor }]}>
        This picks the version of every character opposite you — one choice, applies everywhere.
      </Text>

      {(["default", "variant"] as GenderVariantPref[]).map((pref) => (
        <Pressable
          key={pref}
          style={[
            styles.option,
            {
              backgroundColor: theme.cardBackground,
              borderWidth: theme.cardBorderWidth,
              borderColor: theme.cardBorderColor,
              borderRadius: theme.cardBorderRadius,
            },
            pending && pending !== pref && styles.optionDimmed,
          ]}
          onPress={() => handleSelect(pref)}
          disabled={!!pending}
        >
          {pending === pref ? (
            <ActivityIndicator color={theme.accentColor} />
          ) : (
            <Text style={[styles.optionText, { color: theme.textColor }]}>
              {OPTION_LABELS[narrativeSkin][pref]}
            </Text>
          )}
        </Pressable>
      ))}

      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, gap: 12 },
  title: { fontSize: 24, textAlign: "center", marginBottom: 4 },
  subtitle: { fontSize: 14, textAlign: "center", opacity: 0.7, marginBottom: 20 },
  option: { padding: 20, alignItems: "center", marginBottom: 12 },
  optionDimmed: { opacity: 0.3 },
  optionText: { fontSize: 16, fontWeight: "600" },
  error: { color: "#b00020", fontWeight: "600", textAlign: "center", marginTop: 12 },
});
