import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { NarrativeSkin } from "../../types/models";
import { getSkinTheme } from "../../theme/skinThemes";

// Panel Reveal Animation addendum v2/v3: players need to be told the page
// fills in as they scroll, or a partially-revealed page reads as broken.
// Shown once per skin, first time that skin's feed is opened.
const COPY: Record<NarrativeSkin, string> = {
  detective: "New evidence surfaces as you scroll — keep going to fill in the page.",
  adventure: "The page reveals itself as you continue scrolling.",
  romance: "Keep scrolling — the rest is still coming into view.",
};

function storageKey(skin: NarrativeSkin) {
  return `livingPageTooltipSeen:${skin}`;
}

export default function LivingPageTooltip({ narrativeSkin }: { narrativeSkin: NarrativeSkin }) {
  const [visible, setVisible] = useState(false);
  const theme = getSkinTheme(narrativeSkin);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(storageKey(narrativeSkin)).then((seen) => {
      if (!cancelled && !seen) setVisible(true);
    });
    return () => {
      cancelled = true;
    };
  }, [narrativeSkin]);

  const dismiss = () => {
    setVisible(false);
    AsyncStorage.setItem(storageKey(narrativeSkin), "1");
  };

  if (!visible) return null;

  return (
    <Pressable style={[styles.banner, { backgroundColor: theme.accentColor }]} onPress={dismiss}>
      <Text style={styles.text}>{COPY[narrativeSkin]}</Text>
      <Text style={styles.dismiss}>Got it</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 12,
    gap: 8,
  },
  text: { color: "#fff", fontSize: 13, fontWeight: "600", flex: 1 },
  dismiss: { color: "#fff", fontSize: 12, fontWeight: "800", opacity: 0.9 },
});
