import React from "react";
import { View, Text, Image, ImageBackground, Pressable, StyleSheet, ScrollView } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { ARCHIVAL_BEATS } from "../content/archivalBeats";
import { TEXT_CONTAINERS } from "../content/textContainers";

type Props = NativeStackScreenProps<RootStackParamList, "ArchivalBeat">;

// These beats are the director's own letters, and only ever shown for
// Romance (see QuestFeedScreen) — so the Romance "literal letter content"
// container (Story Direction v50) applies unconditionally here, no
// per-quest classification needed, unlike the Living Page narration boxes.
export default function ArchivalBeatScreen({ navigation, route }: Props) {
  const beat = ARCHIVAL_BEATS.find((b) => b.id === route.params.beatId);
  const letterFrame = TEXT_CONTAINERS.romance?.letter;

  if (!beat) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Story content not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Image source={beat.image} style={styles.image} />
      <Text style={styles.title}>{beat.title}</Text>
      {letterFrame ? (
        <ImageBackground source={letterFrame} resizeMode="stretch" style={styles.letterFrame} imageStyle={styles.letterFrameImage}>
          <Text style={styles.message}>{beat.message}</Text>
        </ImageBackground>
      ) : (
        <Text style={styles.message}>{beat.message}</Text>
      )}
      <Pressable style={styles.continue} onPress={() => navigation.goBack()}>
        <Text style={styles.continueText}>Continue</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  image: { width: "100%", height: 320, borderRadius: 12, marginBottom: 20 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  message: { fontSize: 16, lineHeight: 23, color: "#2B231C" },
  // Padded well past the art's rolled-tube left edge so text never overlaps
  // it. Stretching a landscape-proportioned template behind a long letter
  // is a known approximation (same tradeoff as the Living Page narration
  // boxes) — a proper nine-patch/cap-inset asset would hold its edges at
  // any height, but isn't set up in this environment.
  letterFrame: { paddingVertical: 28, paddingLeft: 36, paddingRight: 20, marginBottom: 28 },
  letterFrameImage: { borderRadius: 4 },
  continue: { backgroundColor: "#111", padding: 16, borderRadius: 12, alignItems: "center" },
  continueText: { color: "#fff", fontWeight: "700" },
  error: { color: "#b00020", fontWeight: "600" },
});
