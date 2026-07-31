import React, { useEffect, useRef, useState } from "react";
import { View, Text, Animated, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { getSkinTheme } from "../theme/skinThemes";

type Props = NativeStackScreenProps<RootStackParamList, "Loading">;

const FLAVOR_LINES = [
  "Gathering evidence…",
  "Tuning into the frequency…",
  "Cross-referencing the archive…",
  "Developing the negatives…",
];

// Bar heights for the mini waveform snippet — arbitrary but fixed, so it
// reads as a captured signal rather than random noise each render.
const WAVEFORM_BARS = [6, 14, 9, 20, 12, 24, 10, 16, 7, 18, 11, 22, 8, 15];

export default function LoadingScreen({ navigation, route }: Props) {
  const { narrativeSkin, next } = route.params;
  const theme = getSkinTheme(narrativeSkin);
  const pulse = useRef(new Animated.Value(0.6)).current;
  const [lineIndex, setLineIndex] = useState(0);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 550, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.6, duration: 550, useNativeDriver: true }),
      ])
    );
    loop.start();

    const textTimer = setInterval(() => {
      setLineIndex((i) => (i + 1) % FLAVOR_LINES.length);
    }, 1300);

    const navTimer = setTimeout(() => {
      navigation.replace(next);
    }, 1800);

    return () => {
      loop.stop();
      clearInterval(textTimer);
      clearTimeout(navTimer);
    };
  }, [navigation, next, pulse]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Tint wash: the neutral evidence scraps below borrow the skin's
          accent only as a color, not a shape change. */}
      <View style={[styles.tint, { backgroundColor: theme.accentColor, opacity: 0.08 }]} />

      <View style={[styles.scrap, styles.photoCorner, { borderColor: theme.accentColor }]} />
      <View style={styles.filmStrip}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.filmHole, { borderColor: theme.textColor }]} />
        ))}
      </View>
      <Text style={[styles.gpsPin, { color: theme.accentColor }]}>📍</Text>
      <View style={[styles.stamp, { borderColor: theme.textColor }]}>
        <Text style={[styles.stampText, { color: theme.textColor }]}>00:00:00</Text>
      </View>

      <Animated.View style={[styles.waveformRow, { opacity: pulse, transform: [{ scaleY: pulse }] }]}>
        {WAVEFORM_BARS.map((h, i) => (
          <View key={i} style={[styles.waveBar, { height: h, backgroundColor: theme.accentColor }]} />
        ))}
      </Animated.View>

      <Text style={[styles.flavorText, { color: theme.textColor }]}>{FLAVOR_LINES[lineIndex]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  tint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  scrap: { position: "absolute" },
  photoCorner: {
    top: "18%",
    left: "12%",
    width: 70,
    height: 70,
    borderWidth: 2,
    borderRadius: 4,
    transform: [{ rotate: "-12deg" }],
    opacity: 0.5,
  },
  filmStrip: {
    position: "absolute",
    top: "22%",
    right: "10%",
    flexDirection: "row",
    gap: 4,
    transform: [{ rotate: "8deg" }],
    opacity: 0.5,
  },
  filmHole: { width: 10, height: 10, borderWidth: 2, borderRadius: 2 },
  gpsPin: { position: "absolute", bottom: "22%", left: "16%", fontSize: 28, opacity: 0.6 },
  stamp: {
    position: "absolute",
    bottom: "20%",
    right: "14%",
    borderWidth: 1.5,
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    transform: [{ rotate: "-6deg" }],
    opacity: 0.5,
  },
  stampText: { fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  waveformRow: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: 24, marginBottom: 20 },
  waveBar: { width: 4, borderRadius: 2 },
  flavorText: { fontSize: 15, fontWeight: "600", opacity: 0.85 },
});
