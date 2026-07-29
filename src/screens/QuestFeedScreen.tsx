import React, { useCallback, useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { Quest } from "../types/models";
import { supabase } from "../lib/supabaseClient";
import { getCurrentUserRow } from "../lib/session";
import { errorMessage } from "../lib/errors";
import { ARCHIVAL_BEATS, type ArchivalBeat } from "../content/archivalBeats";
import SpeakerTag from "../components/SpeakerTag";

type Props = NativeStackScreenProps<RootStackParamList, "QuestFeed">;

// The director's two archival beats are client-side-only content (not DB
// quest rows — see src/content/archivalBeats.ts), prepended for Romance
// players and merged into the same list as real quests.
type FeedItem = { kind: "quest"; quest: Quest } | { kind: "archival"; beat: ArchivalBeat };

export default function QuestFeedScreen({ navigation }: Props) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQuests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await getCurrentUserRow();
      // Geo-constrained quests aren't filtered client-side yet — narrowing
      // by distance to the device's current location is quest-content-level
      // work, not part of this screen-wiring pass.
      let query = supabase.from("quests").select("*").eq("active_bool", true);
      if (user) {
        query = query.eq("narrative_skin", user.narrative_skin_pref);
      }
      const { data, error: queryError } = await query.order("point_reward", { ascending: false });
      if (queryError) throw queryError;

      const archivalItems: FeedItem[] =
        user?.narrative_skin_pref === "romance"
          ? ARCHIVAL_BEATS.map((beat) => ({ kind: "archival" as const, beat }))
          : [];
      const questItems: FeedItem[] = (data ?? []).map((quest) => ({ kind: "quest" as const, quest }));
      setItems([...archivalItems, ...questItems]);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuests();
  }, [loadQuests]);

  const handlePress = (item: FeedItem) => {
    if (item.kind === "archival") {
      navigation.navigate("ArchivalBeat", { beatId: item.beat.id });
      return;
    }
    if (item.quest.quest_type === "identification") {
      navigation.navigate("Identify", { questId: item.quest.id });
      return;
    }
    // capture_type/target_hint are guaranteed non-null for quest_type
    // "capture" by the DB's quests_type_fields_check constraint.
    navigation.navigate("Capture", {
      questId: item.quest.id,
      targetHint: item.quest.target_hint as string,
      speaker: item.quest.speaker,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Quests</Text>
        <Pressable onPress={() => navigation.navigate("Profile")}>
          <Text style={styles.profileLink}>Profile →</Text>
        </Pressable>
      </View>

      {loading && <Text>Loading quests…</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
      {!loading && !error && items.length === 0 && (
        <Text style={styles.empty}>No active quests for your skin yet.</Text>
      )}

      <FlatList
        data={items}
        keyExtractor={(item) => (item.kind === "quest" ? item.quest.id : item.beat.id)}
        renderItem={({ item }) =>
          item.kind === "archival" ? (
            <Pressable style={[styles.questCard, styles.archivalCard]} onPress={() => handlePress(item)}>
              <Text style={styles.archivalLabel}>A message arrived</Text>
              <SpeakerTag speaker="the director" />
              <Text style={styles.questTitle}>{item.beat.title}</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.questCard} onPress={() => handlePress(item)}>
              <SpeakerTag speaker={item.quest.speaker} />
              <Text style={styles.questTitle}>{item.quest.title}</Text>
              <Text style={styles.questDesc}>{item.quest.description}</Text>
              {item.quest.quest_type === "capture" ? (
                <Text style={styles.questTarget}>📸 Photograph: {item.quest.target_hint}</Text>
              ) : (
                <Text style={styles.questTarget}>🔎 Identify a detail in a past submission</Text>
              )}
              <Text style={styles.questReward}>+{item.quest.point_reward} pts</Text>
            </Pressable>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  title: { fontSize: 28, fontWeight: "700" },
  profileLink: { fontSize: 14, color: "#111", fontWeight: "600" },
  empty: { opacity: 0.6, marginTop: 24, textAlign: "center" },
  error: { color: "#b00020", marginTop: 12, textAlign: "center" },
  questCard: { padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#ddd", marginBottom: 12 },
  archivalCard: { borderColor: "#111", borderWidth: 2, backgroundColor: "#faf8f5" },
  archivalLabel: { fontSize: 12, fontWeight: "700", opacity: 0.6, marginBottom: 4, textTransform: "uppercase" },
  questTitle: { fontSize: 17, fontWeight: "600" },
  questDesc: { fontSize: 14, opacity: 0.7, marginTop: 4 },
  questTarget: { fontSize: 14, fontWeight: "600", marginTop: 8 },
  questReward: { fontSize: 14, fontWeight: "600", marginTop: 8, color: "#0a7d32" },
});
