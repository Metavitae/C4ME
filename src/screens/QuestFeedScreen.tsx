import React, { useCallback, useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { Quest } from "../types/models";
import { supabase } from "../lib/supabaseClient";
import { getCurrentUserRow } from "../lib/session";
import { errorMessage } from "../lib/errors";

type Props = NativeStackScreenProps<RootStackParamList, "QuestFeed">;

export default function QuestFeedScreen({ navigation }: Props) {
  const [quests, setQuests] = useState<Quest[]>([]);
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
      setQuests(data ?? []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuests();
  }, [loadQuests]);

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
      {!loading && !error && quests.length === 0 && (
        <Text style={styles.empty}>No active quests for your skin yet.</Text>
      )}

      <FlatList
        data={quests}
        keyExtractor={(q) => q.id}
        renderItem={({ item }) => (
          <Pressable
            style={styles.questCard}
            onPress={() => navigation.navigate("Capture", { questId: item.id, targetHint: item.target_hint })}
          >
            <Text style={styles.questTitle}>{item.title}</Text>
            <Text style={styles.questDesc}>{item.description}</Text>
            <Text style={styles.questTarget}>📸 Photograph: {item.target_hint}</Text>
            <Text style={styles.questReward}>+{item.point_reward} pts</Text>
          </Pressable>
        )}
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
  questTitle: { fontSize: 17, fontWeight: "600" },
  questDesc: { fontSize: 14, opacity: 0.7, marginTop: 4 },
  questTarget: { fontSize: 14, fontWeight: "600", marginTop: 8 },
  questReward: { fontSize: 14, fontWeight: "600", marginTop: 8, color: "#0a7d32" },
});
