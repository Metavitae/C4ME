import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { getSkinTheme } from "../theme/skinThemes";

type Props = NativeStackScreenProps<RootStackParamList, "SubmissionResult">;

export default function SubmissionResultScreen({ navigation, route }: Props) {
  const { status, pointsAwarded, afterSubmitText, narrativeSkin } = route.params;
  const theme = getSkinTheme(narrativeSkin);

  const copy =
    status === "approved"
      ? { headline: "Nice catch.", body: `+${pointsAwarded} points added to your balance.` }
      : status === "flagged_for_review"
      ? { headline: "Under review.", body: "This one needs a manual look before points are awarded." }
      : status === "rejected"
      ? { headline: "No match.", body: "The capture didn't match this quest — no points awarded." }
      : { headline: "Submitted.", body: "We're checking this now." };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text
        style={[
          styles.headline,
          {
            color: theme.textColor,
            fontFamily: theme.headerFontFamily,
            fontWeight: theme.headerFontWeight,
            fontStyle: theme.headerFontStyle ?? "normal",
            letterSpacing: theme.headerLetterSpacing,
          },
        ]}
      >
        {copy.headline}
      </Text>
      <Text style={[styles.body, { color: theme.textColor }]}>{copy.body}</Text>
      {afterSubmitText && (
        <Text style={[styles.narrative, { color: theme.textColor }]}>{afterSubmitText}</Text>
      )}

      <Pressable
        style={[styles.button, { backgroundColor: theme.accentColor }]}
        onPress={() => navigation.popToTop()}
      >
        <Text style={styles.buttonText}>Back to quests</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, gap: 8 },
  headline: { fontSize: 26, fontWeight: "700" },
  body: { fontSize: 16, opacity: 0.7, textAlign: "center", marginBottom: 24 },
  narrative: { fontSize: 15, textAlign: "center", marginBottom: 24, paddingHorizontal: 8, lineHeight: 21 },
  button: { backgroundColor: "#111", paddingVertical: 14, paddingHorizontal: 28, borderRadius: 12 },
  buttonText: { color: "#fff", fontWeight: "600" },
});
