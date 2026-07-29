import React from "react";
import { View, Text, StyleSheet } from "react-native";

// Deterministic color per character name so the same speaker always reads
// the same way across the feed, capture, and review screens — no data to
// keep in sync, just a hash of the name.
const PALETTE = ["#7c5cbf", "#c2571b", "#1c6e5c", "#a6334f", "#2456a8", "#5a6b1f"];
function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function SpeakerTag({ speaker, light }: { speaker: string; light?: boolean }) {
  const initial = speaker.replace(/^the /i, "").charAt(0).toUpperCase();
  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: colorFor(speaker) }]}>
        <Text style={styles.avatarText}>{initial}</Text>
      </View>
      <Text style={[styles.name, light && styles.nameLight]}>{speaker}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  avatar: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  name: { fontSize: 12, fontWeight: "700", opacity: 0.65, textTransform: "uppercase", letterSpacing: 0.5 },
  nameLight: { color: "#fff", opacity: 0.9 },
});
