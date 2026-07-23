import React, { useEffect, useState } from "react";
import { View, Text, Image, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { blurAndStripMedia } from "../lib/blurPipeline";

type Props = NativeStackScreenProps<RootStackParamList, "ReviewBlur">;

export default function ReviewBlurScreen({ navigation, route }: Props) {
  const { questId, rawUri, gpsLat, gpsLon, deviceTimestamp } = route.params;
  const [blurredUri, setBlurredUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    blurAndStripMedia(rawUri)
      .then((result) => setBlurredUri(result.blurredUri))
      .catch((e) => setError(e.message ?? "Blur step failed."));
  }, [rawUri]);

  const handleSubmit = () => {
    if (!blurredUri) return;
    // TODO: upload blurredUri to Supabase Storage, insert Submission row
    // (status: "pending"), then call runVisionCheck() + resolveSubmissionStatus().
    navigation.navigate("SubmissionResult", { questId, status: "pending" });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Review before you submit</Text>

      {!blurredUri && !error && (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text style={styles.hint}>Blurring faces and stripping location data…</Text>
        </View>
      )}

      {error && (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Text style={styles.hint}>
            blurAndStripMedia() is a stub — wire the real on-device blur pipeline in
            src/lib/blurPipeline.ts before this screen works end to end.
          </Text>
        </View>
      )}

      {blurredUri && (
        <>
          <Image source={{ uri: blurredUri }} style={styles.preview} />
          <Text style={styles.meta}>
            {gpsLat?.toFixed(5)}, {gpsLon?.toFixed(5)} · {new Date(deviceTimestamp).toLocaleString()}
          </Text>
          <Pressable style={styles.retake} onPress={() => navigation.goBack()}>
            <Text style={styles.retakeText}>Retake</Text>
          </Pressable>
          <Pressable style={styles.submit} onPress={handleSubmit}>
            <Text style={styles.submitText}>Submit</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 8 },
  hint: { opacity: 0.6, textAlign: "center", paddingHorizontal: 24 },
  error: { color: "#b00020", fontWeight: "600" },
  preview: { flex: 1, borderRadius: 12, marginBottom: 12 },
  meta: { opacity: 0.6, fontSize: 13, marginBottom: 16 },
  retake: { padding: 14, alignItems: "center" },
  retakeText: { fontWeight: "600" },
  submit: { backgroundColor: "#111", padding: 16, borderRadius: 12, alignItems: "center" },
  submitText: { color: "#fff", fontWeight: "700" },
});
