import React, { useEffect, useState } from "react";
import { View, Text, Image, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { File } from "expo-file-system";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { Quest, SubmissionStatus } from "../types/models";
import { blurAndStripMedia } from "../lib/blurPipeline";
import { runVisionCheck, VISION_CONFIDENCE_THRESHOLD } from "../lib/aiRouter";
import { supabase } from "../lib/supabaseClient";
import { getCurrentUserRow, getOrCreateUserId } from "../lib/session";
import { resolveQuestText } from "../lib/genderVariant";
import { errorMessage } from "../lib/errors";
import { getSkinTheme } from "../theme/skinThemes";
import EvidenceFrame from "../components/EvidenceFrame";

type Props = NativeStackScreenProps<RootStackParamList, "ReviewBlur">;

export default function ReviewBlurScreen({ navigation, route }: Props) {
  const { questId, rawUri, gpsLat, gpsLon, deviceTimestamp, narrativeSkin } = route.params;
  const theme = getSkinTheme(narrativeSkin);
  const insets = useSafeAreaInsets();
  const [quest, setQuest] = useState<Quest | null>(null);
  const [blurredUri, setBlurredUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Quest is fetched here (rather than only in handleSubmit, as before) so
  // its real capture_type is known before blurAndStripMedia runs — passing
  // that through is what lets blurPipeline's deliberate video-blur safety
  // block actually engage instead of every submission silently defaulting
  // to the photo path regardless of what was captured.
  useEffect(() => {
    (async () => {
      try {
        const { data: questRow, error: questError } = await supabase
          .from("quests")
          .select("*")
          .eq("id", questId)
          .single();
        if (questError) throw questError;

        const currentUser = await getCurrentUserRow();
        const resolvedQuest = { ...questRow, ...resolveQuestText(questRow, currentUser?.gender_variant_pref ?? "default") };
        setQuest(resolvedQuest);

        const result = await blurAndStripMedia(rawUri, resolvedQuest.capture_type ?? "photo");
        setBlurredUri(result.blurredUri);
      } catch (e) {
        setError(errorMessage(e));
      }
    })();
  }, [rawUri, questId]);

  const handleSubmit = async () => {
    if (!blurredUri || !quest) return;
    setSubmitting(true);
    setError(null);
    try {
      const userId = await getOrCreateUserId();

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
        // Non-null here by the same DB guarantee QuestFeedScreen relies on
        // (quests_type_fields_check requires target_hint on every
        // quest_type='capture' row, which is the only kind ReviewBlurScreen
        // ever handles) — the field is nullable at the table level only
        // because identification-type rows don't carry one.
        targetHint: quest.target_hint as string,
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
        narrativeSkin,
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingBottom: 20 + insets.bottom }]}>
      <Text
        style={[
          styles.title,
          {
            color: theme.textColor,
            fontFamily: theme.headerFontFamily,
            fontWeight: theme.headerFontWeight,
            fontStyle: theme.headerFontStyle ?? "normal",
            letterSpacing: theme.headerLetterSpacing,
          },
        ]}
      >
        Review before you submit
      </Text>

      {!blurredUri && !error && (
        <View style={styles.center}>
          <ActivityIndicator color={theme.accentColor} />
          <Text style={[styles.hint, { color: theme.textColor }]}>
            Blurring faces and stripping location data…
          </Text>
        </View>
      )}

      {error && !blurredUri && (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
        </View>
      )}

      {blurredUri && (
        <>
          <EvidenceFrame narrativeSkin={narrativeSkin} style={styles.preview}>
            <Image
              source={{ uri: blurredUri }}
              resizeMode="cover"
              style={[
                styles.previewImage,
                narrativeSkin !== "romance" && {
                  borderWidth: theme.cardBorderWidth,
                  borderColor: theme.cardBorderColor,
                  borderRadius: theme.cardBorderRadius,
                },
              ]}
            />
          </EvidenceFrame>
          <Text style={[styles.meta, { color: theme.textColor }]}>
            {gpsLat?.toFixed(5)}, {gpsLon?.toFixed(5)} · {new Date(deviceTimestamp).toLocaleString()}
          </Text>
          {error && <Text style={styles.error}>{error}</Text>}
          <Pressable style={styles.retake} onPress={() => navigation.goBack()} disabled={submitting}>
            <Text style={[styles.retakeText, { color: theme.textColor }]}>Retake</Text>
          </Pressable>
          <Pressable
            style={[styles.submit, { backgroundColor: theme.accentColor }, submitting && styles.submitDisabled]}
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
  preview: { flex: 1, marginBottom: 12 },
  previewImage: { flex: 1, width: "100%" },
  meta: { opacity: 0.6, fontSize: 13, marginBottom: 16 },
  retake: { padding: 14, alignItems: "center" },
  retakeText: { fontWeight: "600" },
  submit: { backgroundColor: "#111", padding: 16, borderRadius: 12, alignItems: "center" },
  submitDisabled: { opacity: 0.5 },
  submitText: { color: "#fff", fontWeight: "700" },
});
