import React from "react";
import { View, Text, Image, Pressable, StyleSheet, ScrollView } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { ARCHIVAL_BEATS } from "../content/archivalBeats";

type Props = NativeStackScreenProps<RootStackParamList, "ArchivalBeat">;

export default function ArchivalBeatScreen({ navigation, route }: Props) {
  const beat = ARCHIVAL_BEATS.find((b) => b.id === route.params.beatId);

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
      <Text style={styles.message}>{beat.message}</Text>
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
  message: { fontSize: 16, lineHeight: 23, marginBottom: 28 },
  continue: { backgroundColor: "#111", padding: 16, borderRadius: 12, alignItems: "center" },
  continueText: { color: "#fff", fontWeight: "700" },
  error: { color: "#b00020", fontWeight: "600" },
});
