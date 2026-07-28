import React, { useEffect, useState } from "react";
import { View, Text, Image, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { File } from "expo-file-system";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { SubmissionStatus } from "../types/models";
import { blurAndStripMedia } from "../lib/blurPipeline";
import { runVisionCheck, VISION_CONFIDENCE_THRESHOLD } from "../lib/aiRouter";
import { supabase } from "../lib/supabaseClient";
import { getOrCreateUserId } from "../lib/session";
import { errorMessage } from "../lib/errors";

type Props = NativeStackScreenProps<RootStackParamList, "ReviewBlur">;

export default function ReviewBlurScreen({ navigation, route }: Props) {
  const { questId, rawUri, gpsLat, gpsLon, deviceTimestamp } = route.params;
  const insets = useSafeAreaInsets();
  const [blurredUri, setBlurredUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    blurAndStripMedia(rawUri)
      .then((result) => setBlurredUri(result.blurredUri))
      .catch((e) => setError(e.message ?? "Blur step failed."));
  }, [rawUri]);

  const handleSubmit = async () => {
    if (!blurredUri) return;
    setSubmitting(true);
    setError(null);
    try {
      const userId = await getOrCreateUserId();

      const { data: quest, error: questError } = await supabase
        .from("quests")
        .select("*")
        .eq("id", questId)
        .single();
      if (questError) throw questError;

      const storagePath = `${userId}/${Date.now()}.png`;
      const fileBytes = await new File(blurredUri).bytes();
      const { error: uploadError } = await supabase.storage
        .from("submissions")
        .upload(storagePath, fileBytes, { contentType: "image/png" });
      if (uploadError) throw uploadError;

      // Bucket is private — the Edge Function/OpenRouter need a URL they can
      // actually fetch, so sign one instead of relying on a public bucket.
      const { data: signedUrlData, error: signError } = await supabase.storage
        .from("submissions")
        .createSignedUrl(storagePath, 300);
      if (signError) throw signError;

      const visionResult = await runVisionCheck({
        blurredImageUrl: signedUrlData.signedUrl,
        targetHint: quest.target_hint,
      });

      const belowThreshold = visionResult.confidence < VISION_CONFIDENCE_THRESHOLD;
      let status: SubmissionStatus;
      let pointsAwarded = 0;
      if (visionResult.status === "flag" || belowThreshold) {
        status = "flagged_for_review";
      } else if (visionResult.status === "pass") {
        status = "approved";
        pointsAwarded = quest.point_reward;
      } else {
        status = "rejected";
      }

      const { data: submission, error: insertError } = await supabase
        .from("submissions")
        .insert({
          user_id: userId,
          quest_id: questId,
          media_type: quest.capture_type,
          storage_path: storagePath,
          // gps_lat/gps_lon are NOT NULL in the schema; CaptureScreen can hand
          // back null if location permission was denied or hadn't resolved
          // yet — 0,0 is a placeholder, not a real fallback location.
          gps_lat: gpsLat ?? 0,
          gps_lon: gpsLon ?? 0,
          device_timestamp: deviceTimestamp,
          // No character-select UI exists yet (quest content is explicitly
          // out of scope for this pass) — every submission is "protagonist"
          // until that's built.
          played_as: "protagonist",
          auto_blur_applied: true,
          auto_vision_status: visionResult.status,
          auto_vision_confidence: visionResult.confidence,
          status,
          points_awarded: pointsAwarded,
        })
        .select()
        .single();
      if (insertError) throw insertError;

      if (pointsAwarded > 0) {
        const { error: awardError } = await supabase.rpc("award_points", {
          p_user_id: userId,
          p_submission_id: submission.id,
          p_delta: pointsAwarded,
          p_reason: `Quest: ${quest.title}`,
        });
        if (awardError) throw awardError;
      }

      navigation.navigate("SubmissionResult", {
        questId,
        status,
        pointsAwarded,
        afterSubmitText: status === "approved" ? quest.after_submit_text : undefined,
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingBottom: 20 + insets.bottom }]}>
      <Text style={styles.title}>Review before you submit</Text>

      {!blurredUri && !error && (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text style={styles.hint}>Blurring faces and stripping location data…</Text>
        </View>
      )}

      {error && !blurredUri && (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
        </View>
      )}

      {blurredUri && (
        <>
          <Image source={{ uri: blurredUri }} style={styles.preview} />
          <Text style={styles.meta}>
            {gpsLat?.toFixed(5)}, {gpsLon?.toFixed(5)} · {new Date(deviceTimestamp).toLocaleString()}
          </Text>
          {error && <Text style={styles.error}>{error}</Text>}
          <Pressable style={styles.retake} onPress={() => navigation.goBack()} disabled={submitting}>
            <Text style={styles.retakeText}>Retake</Text>
          </Pressable>
          <Pressable
            style={[styles.submit, submitting && styles.submitDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>Submit</Text>
            )}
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
  submitDisabled: { opacity: 0.5 },
  submitText: { color: "#fff", fontWeight: "700" },
});
