import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { Quest } from "../types/models";
import { supabase } from "../lib/supabaseClient";
import { getOrCreateUserId } from "../lib/session";
import { errorMessage } from "../lib/errors";

type Props = NativeStackScreenProps<RootStackParamList, "Identify">;

interface CandidateSubmission {
  id: string;
  storage_path: string;
  created_at: string;
  quests: { title: string } | null;
}

export default function IdentifySubmissionScreen({ navigation, route }: Props) {
  const { questId } = route.params;
  const insets = useSafeAreaInsets();
  const [quest, setQuest] = useState<Quest | null>(null);
  const [candidates, setCandidates] = useState<CandidateSubmission[]>([]);
  const [selected, setSelected] = useState<CandidateSubmission | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: questRow, error: questError } = await supabase
        .from("quests")
        .select("*")
        .eq("id", questId)
        .single();
      if (questError) throw questError;
      setQuest(questRow);

      // Identification is narratively "playing as" a counterpart character,
      // but there's no real dual-authorship yet — mechanically this just
      // reviews the player's own past submissions within the same skin.
      const { data: subs, error: subsError } = await supabase
        .from("submissions")
        .select("id, storage_path, created_at, quests!inner(title, narrative_skin)")
        .eq("quests.narrative_skin", questRow.narrative_skin)
        .order("created_at", { ascending: false })
        .limit(20);
      if (subsError) throw subsError;
      setCandidates((subs ?? []) as unknown as CandidateSubmission[]);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [questId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSelect = async (submission: CandidateSubmission) => {
    setSelected(submission);
    setPreviewUrl(null);
    setError(null);
    try {
      const { data, error: signError } = await supabase.storage
        .from("submissions")
        .createSignedUrl(submission.storage_path, 300);
      if (signError) throw signError;
      setPreviewUrl(data.signedUrl);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const handleSubmit = async () => {
    if (!quest || !selected || !label.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const userId = await getOrCreateUserId();

      const { data: identification, error: insertError } = await supabase
        .from("identifications")
        .insert({
          quest_id: quest.id,
          submission_id: selected.id,
          identifying_user_id: userId,
          label: label.trim(),
          points_awarded: quest.point_reward,
        })
        .select()
        .single();
      if (insertError) throw insertError;

      const { error: awardError } = await supabase.rpc("award_points", {
        p_user_id: userId,
        p_submission_id: selected.id,
        p_delta: quest.point_reward,
        // Canon identification quest titles already start with
        // "Identification: " (e.g. "Identification: What Priya Didn't Log") —
        // don't re-prefix, or the ledger/Profile history shows it doubled.
        p_reason: quest.title,
      });
      if (awardError) throw awardError;

      navigation.replace("SubmissionResult", {
        questId: quest.id,
        status: "approved",
        pointsAwarded: quest.point_reward,
        afterSubmitText: quest.after_submit_text,
      });
      void identification;
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!quest) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? "Quest not found."}</Text>
      </View>
    );
  }

  if (!selected) {
    return (
      <View style={styles.container}>
        <Text style={styles.speaker}>{quest.speaker}</Text>
        <Text style={styles.description}>{quest.description}</Text>
        <Text style={styles.sectionLabel}>Pick one of your submissions to review:</Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <FlatList
          data={candidates}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={styles.empty}>No submissions yet in this story to identify.</Text>
          }
          renderItem={({ item }) => (
            <Pressable style={styles.candidateRow} onPress={() => handleSelect(item)}>
              <Text style={styles.candidateTitle}>{item.quests?.title ?? "Submission"}</Text>
              <Text style={styles.candidateDate}>
                {new Date(item.created_at).toLocaleDateString()}
              </Text>
            </Pressable>
          )}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.speaker}>{quest.speaker}</Text>
      {previewUrl ? (
        <Image source={{ uri: previewUrl }} style={styles.preview} />
      ) : (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      )}
      <Text style={styles.sectionLabel}>What did you notice?</Text>
      <TextInput
        style={styles.input}
        value={label}
        onChangeText={setLabel}
        placeholder="Describe the detail you're identifying..."
        multiline
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <Pressable
        style={[
          styles.submit,
          { marginBottom: insets.bottom },
          (submitting || !label.trim()) && styles.submitDisabled,
        ]}
        onPress={handleSubmit}
        disabled={submitting || !label.trim()}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitText}>Submit identification</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  speaker: { fontSize: 15, fontWeight: "700", opacity: 0.6, marginBottom: 4 },
  description: { fontSize: 16, marginBottom: 16 },
  sectionLabel: { fontSize: 14, fontWeight: "600", marginTop: 12, marginBottom: 8 },
  empty: { opacity: 0.6, marginTop: 12 },
  candidateRow: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 8,
  },
  candidateTitle: { fontSize: 15, fontWeight: "600" },
  candidateDate: { fontSize: 12, opacity: 0.6, marginTop: 2 },
  preview: { width: "100%", height: 240, borderRadius: 12, marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 12,
    minHeight: 80,
    textAlignVertical: "top",
  },
  error: { color: "#b00020", fontWeight: "600", marginVertical: 8 },
  submit: {
    backgroundColor: "#111",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  submitDisabled: { opacity: 0.5 },
  submitText: { color: "#fff", fontWeight: "700" },
});
