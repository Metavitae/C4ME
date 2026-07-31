import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ImageBackground,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
  type ImageSourcePropType,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { NarrativeSkin } from "../types/models";
import { SKIN_THEMES, type SkinTheme } from "../theme/skinThemes";

type Props = NativeStackScreenProps<RootStackParamList, "Onboarding">;

// `image` is the art hook: leave undefined until the Leonardo-generated
// scene art (alley / antenna field / window) lands, then just fill it in
// here — no other code changes needed, see TriptychPanel below.
const PANELS: { key: NarrativeSkin; label: string; image?: ImageSourcePropType }[] = [
  { key: "detective", label: "DETECTIVE" },
  { key: "adventure", label: "ADVENTURE" },
  { key: "romance", label: "ROMANCE" },
];

const WAVE_HEIGHT = 24;

// Builds a simple two-cycle sine path across the given width — the
// "frequency wave" that visually ties the three panels into one title.
function buildWavePath(width: number, height: number): string {
  const midY = height / 2;
  const amplitude = height / 2 - 2;
  const steps = 48;
  let d = `M 0 ${midY}`;
  for (let i = 1; i <= steps; i++) {
    const x = (width / steps) * i;
    const y = midY + Math.sin((i / steps) * Math.PI * 4) * amplitude;
    d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

function TriptychPanel({
  theme,
  label,
  image,
  dimmed,
  pending,
  onPress,
  disabled,
}: {
  theme: SkinTheme;
  label: string;
  image?: ImageSourcePropType;
  dimmed: boolean;
  pending: boolean;
  onPress: () => void;
  disabled: boolean;
}) {
  const content = (
    <>
      {pending && (
        <View style={styles.panelLoading}>
          <ActivityIndicator color={theme.accentColor} />
        </View>
      )}
      <View style={[styles.panelAccent, { backgroundColor: theme.accentColor, opacity: dimmed ? 0.3 : 1 }]} />
      <Text
        style={[
          styles.panelLabel,
          {
            color: theme.textColor,
            fontFamily: theme.headerFontFamily,
            fontWeight: theme.headerFontWeight,
            fontStyle: theme.headerFontStyle ?? "normal",
            letterSpacing: theme.headerLetterSpacing,
            opacity: dimmed ? 0.3 : 1,
          },
        ]}
      >
        {label}
      </Text>
    </>
  );

  // No art yet for any skin — falls back to the flat color fill exactly as
  // before. Once `image` is set, the theme's background/border becomes a
  // tinted overlay + frame around the artwork instead of a solid fill.
  if (image) {
    return (
      <Pressable style={styles.panel} onPress={onPress} disabled={disabled}>
        <ImageBackground
          source={image}
          resizeMode="cover"
          style={[styles.panelImageBackground, { borderColor: theme.cardBorderColor }]}
        >
          <View style={[styles.panelImageOverlay, { backgroundColor: theme.background }]} />
          {content}
        </ImageBackground>
      </Pressable>
    );
  }

  return (
    <Pressable
      style={[styles.panel, { backgroundColor: theme.background }]}
      onPress={onPress}
      disabled={disabled}
    >
      {content}
    </Pressable>
  );
}

// "The Triptych Threshold" — the front door before any onboarding/feed
// exists for a device. Tapping a panel IS the skin-selection mechanism;
// there was no separate picker to preserve, this screen already owned that
// job (see upsertUserOnboarding below), so this is a restyle of the existing
// selection flow, not a second one.
export default function OnboardingScreen({ navigation }: Props) {
  const [pending, setPending] = useState<NarrativeSkin | null>(null);
  const { width } = useWindowDimensions();

  // Skin choice is persisted together with the gender-variant pick on the
  // next screen (upsertUserOnboarding takes both) — nothing to save here,
  // this screen just forwards the skin and moves on.
  const handleSelect = (skin: NarrativeSkin) => {
    if (pending) return;
    setPending(skin);
    navigation.navigate("GenderVariant", { narrativeSkin: skin });
  };

  const wavePath = buildWavePath(width, WAVE_HEIGHT);

  return (
    <View style={styles.container}>
      <View style={styles.panelRow}>
        {PANELS.map(({ key, label, image }) => (
          <TriptychPanel
            key={key}
            theme={SKIN_THEMES[key]}
            label={label}
            image={image}
            dimmed={!!pending && pending !== key}
            pending={pending === key}
            disabled={!!pending}
            onPress={() => handleSelect(key)}
          />
        ))}
      </View>

      {/* Shared brand element: one wave crossing all three panels, kept
          neutral so it reads as "The Frequency Triptych" title rather than
          belonging to any single skin. White backing stroke keeps it
          legible over both light and dark panel fills. */}
      <View style={styles.waveRow} pointerEvents="none">
        <Svg width={width} height={WAVE_HEIGHT}>
          <Path d={wavePath} stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" />
          <Path d={wavePath} stroke="#000" strokeWidth={2} fill="none" strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  panelRow: { flex: 1, flexDirection: "row" },
  panel: { flex: 1, justifyContent: "flex-end", alignItems: "center", paddingBottom: 48 },
  panelImageBackground: {
    flex: 1,
    width: "100%",
    justifyContent: "flex-end",
    alignItems: "center",
    paddingBottom: 48,
    borderWidth: 2,
    overflow: "hidden",
  },
  panelImageOverlay: { ...StyleSheet.absoluteFillObject, opacity: 0.35 },
  panelLoading: { position: "absolute", top: "45%" },
  panelAccent: { width: 28, height: 4, borderRadius: 2, marginBottom: 12 },
  panelLabel: { fontSize: 16 },
  waveRow: { position: "absolute", top: 72, left: 0, right: 0, height: WAVE_HEIGHT },
  error: {
    position: "absolute",
    bottom: 16,
    left: 16,
    right: 16,
    textAlign: "center",
    color: "#b00020",
    fontWeight: "600",
  },
});
