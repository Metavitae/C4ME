import React, { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { Quest } from "../types/models";

type Props = NativeStackScreenProps<RootStackParamList, "QuestFeed">;

export default function QuestFeedScreen({ navigation }: Props) {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // TODO: fetch active quests from Supabase, filtered by the user's
    // narrative_skin_pref and geo_constraint (if any).
    setLoading(false);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Quests</Text>
        <Pressable onPress={() => navigation.navigate("Profile")}>
          <Text style={styles.profileLink}>Profile →</Text>
        </Pressable>
      </View>

      {loading && <Text>Loading quests…</Text>}
      {!loading && quests.length === 0 && (
        <Text style={styles.empty}>
          No active quests yet — wire this screen up to Supabase's Quest table.
        </Text>
      )}

      <FlatList
        data={quests}
        keyExtractor={(q) => q.id}
        renderItem={({ item }) => (
          <Pressable
            style={styles.questCard}
            onPress={() => navigation.navigate("Capture", { questId: item.id })}
          >
            <Text style={styles.questTitle}>{item.title}</Text>
            <Text style={styles.questDesc}>{item.description}</Text>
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
  questCard: { padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#ddd", marginBottom: 12 },
  questTitle: { fontSize: 17, fontWeight: "600" },
  questDesc: { fontSize: 14, opacity: 0.7, marginTop: 4 },
  questReward: { fontSize: 14, fontWeight: "600", marginTop: 8, color: "#0a7d32" },
});
