import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { NarrativeSkin } from "../types/models";

type Props = NativeStackScreenProps<RootStackParamList, "Onboarding">;

const SKINS: { key: NarrativeSkin; label: string; blurb: string }[] = [
  { key: "detective", label: "Detective", blurb: "Investigate the world around you." },
  { key: "adventure", label: "Adventure", blurb: "Explore and document the unknown." },
  { key: "romance", label: "Romance", blurb: "Notice the small, telling details." },
];

export default function OnboardingScreen({ navigation }: Props) {
  const [selected, setSelected] = useState<NarrativeSkin | null>(null);

  const handleContinue = () => {
    if (!selected) return;
    // TODO: create/upsert User row (device_id + narrative_skin_pref) via Supabase.
    navigation.replace("QuestFeed");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>See For Me</Text>
      <Text style={styles.subtitle}>Pick how you want to play.</Text>

      {SKINS.map((skin) => (
        <Pressable
          key={skin.key}
          onPress={() => setSelected(skin.key)}
          style={[styles.card, selected === skin.key && styles.cardSelected]}
        >
          <Text style={styles.cardLabel}>{skin.label}</Text>
          <Text style={styles.cardBlurb}>{skin.blurb}</Text>
        </Pressable>
      ))}

      <Pressable
        style={[styles.continueButton, !selected && styles.continueDisabled]}
        onPress={handleContinue}
        disabled={!selected}
      >
        <Text style={styles.continueText}>Continue</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
  title: { fontSize: 32, fontWeight: "700", textAlign: "center" },
  subtitle: { fontSize: 16, textAlign: "center", marginBottom: 16, opacity: 0.7 },
  card: { padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#ddd" },
  cardSelected: { borderColor: "#333", backgroundColor: "#f5f5f5" },
  cardLabel: { fontSize: 18, fontWeight: "600" },
  cardBlurb: { fontSize: 14, opacity: 0.7, marginTop: 4 },
  continueButton: {
    marginTop: 24,
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  continueDisabled: { opacity: 0.4 },
  continueText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
