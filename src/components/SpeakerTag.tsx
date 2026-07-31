import React from "react";
import { View, Text, Image, StyleSheet, type ImageSourcePropType } from "react-native";
import { CHARACTER_PORTRAITS } from "../content/characterPortraits";

// Deterministic color per character name so the same speaker always reads
// the same way across the feed, capture, and review screens — no data to
// keep in sync, just a hash of the name.
const PALETTE = ["#7c5cbf", "#c2571b", "#1c6e5c", "#a6334f", "#2456a8", "#5a6b1f"];
function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function SpeakerTag({
  speaker,
  light,
  portrait: portraitOverride,
}: {
  speaker: string;
  light?: boolean;
  // Callers that already resolved a gender-variant portrait (see
  // resolveSpeakerDisplay) pass it explicitly — Voss's case needs this
  // since her displayed name never changes but her portrait still does.
  portrait?: ImageSourcePropType;
}) {
  const initial = speaker.replace(/^the /i, "").charAt(0).toUpperCase();
  const portrait = portraitOverride ?? CHARACTER_PORTRAITS[speaker];
  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: colorFor(speaker) }]}>
        {portrait ? (
          <Image source={portrait} style={styles.portrait} />
        ) : (
          <Text style={styles.avatarText}>{initial}</Text>
        )}
      </View>
      <Text style={[styles.name, light && styles.nameLight]}>{speaker}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  avatar: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  // Slightly smaller than the avatar circle so the hash-color still shows
  // as a ring — the "fallback/border accent" called for in v42.
  portrait: { width: 18, height: 18, borderRadius: 9 },
  avatarText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  name: { fontSize: 12, fontWeight: "700", opacity: 0.65, textTransform: "uppercase", letterSpacing: 0.5 },
  nameLight: { color: "#fff", opacity: 0.9 },
});
