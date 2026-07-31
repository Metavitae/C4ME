import React from "react";
import { View, StyleSheet, type ViewStyle, type StyleProp } from "react-native";
import type { NarrativeSkin } from "../types/models";
import { getSkinTheme } from "../theme/skinThemes";

const BRACKET_SIZE = 28;
const BRACKET_THICKNESS = 3;
const BRACKET_INSET = 16;

// Carries the "you are behind the camera, capturing evidence" identity
// through both the live viewfinder (CaptureScreen) and the post-capture
// preview (ReviewBlurScreen), so the frame doesn't change mid-flow.
export default function EvidenceFrame({
  narrativeSkin,
  children,
  style,
}: {
  narrativeSkin: NarrativeSkin;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = getSkinTheme(narrativeSkin);

  if (narrativeSkin === "romance") {
    // Instant-photo frame: soft white border, heavier on the bottom (like a
    // real Polaroid), a slight fixed tilt so it reads as tactile rather
    // than a precise technical rectangle.
    return (
      <View style={[styles.polaroidOuter, style]}>
        <View style={styles.polaroidFrame}>
          <View style={styles.polaroidInner}>{children}</View>
        </View>
      </View>
    );
  }

  const bracketColor = narrativeSkin === "adventure" ? "#fff" : "#000";

  return (
    <View style={[styles.fill, style]}>
      {children}
      <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
        <View style={[styles.bracket, styles.topLeft, { borderColor: bracketColor }]} />
        <View style={[styles.bracket, styles.topRight, { borderColor: bracketColor }]} />
        <View style={[styles.bracket, styles.bottomLeft, { borderColor: bracketColor }]} />
        <View style={[styles.bracket, styles.bottomRight, { borderColor: bracketColor }]} />
        {narrativeSkin === "adventure" && (
          <>
            <View style={[styles.energyGlow, styles.energyTopLeft, { backgroundColor: theme.accentColor }]} />
            <View style={[styles.energyLine, styles.energyTopLeft, { backgroundColor: theme.accentColor }]} />
            <View style={[styles.energyGlow, styles.energyTopRight, { backgroundColor: theme.accentColor }]} />
            <View style={[styles.energyLine, styles.energyTopRight, { backgroundColor: theme.accentColor }]} />
            <View style={[styles.energyGlow, styles.energyBottomLeft, { backgroundColor: theme.accentColor }]} />
            <View style={[styles.energyLine, styles.energyBottomLeft, { backgroundColor: theme.accentColor }]} />
            <View style={[styles.energyGlow, styles.energyBottomRight, { backgroundColor: theme.accentColor }]} />
            <View style={[styles.energyLine, styles.energyBottomRight, { backgroundColor: theme.accentColor }]} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bracket: { position: "absolute", width: BRACKET_SIZE, height: BRACKET_SIZE },
  topLeft: {
    top: BRACKET_INSET,
    left: BRACKET_INSET,
    borderTopWidth: BRACKET_THICKNESS,
    borderLeftWidth: BRACKET_THICKNESS,
  },
  topRight: {
    top: BRACKET_INSET,
    right: BRACKET_INSET,
    borderTopWidth: BRACKET_THICKNESS,
    borderRightWidth: BRACKET_THICKNESS,
  },
  bottomLeft: {
    bottom: BRACKET_INSET,
    left: BRACKET_INSET,
    borderBottomWidth: BRACKET_THICKNESS,
    borderLeftWidth: BRACKET_THICKNESS,
  },
  bottomRight: {
    bottom: BRACKET_INSET,
    right: BRACKET_INSET,
    borderBottomWidth: BRACKET_THICKNESS,
    borderRightWidth: BRACKET_THICKNESS,
  },
  // A short diagonal segment flaring out from each bracket's corner point —
  // the "energy-line accent" evoking a scanning reticle. Rendered twice per
  // corner (a wide low-opacity "glow" layer behind a thin solid line).
  energyLine: { position: "absolute", width: 22, height: 2, borderRadius: 1, opacity: 0.9 },
  energyGlow: { position: "absolute", width: 22, height: 6, borderRadius: 3, opacity: 0.25 },
  energyTopLeft: { top: BRACKET_INSET - 3, left: BRACKET_INSET - 3, transform: [{ rotate: "-45deg" }] },
  energyTopRight: { top: BRACKET_INSET - 3, right: BRACKET_INSET - 3, transform: [{ rotate: "45deg" }] },
  energyBottomLeft: { bottom: BRACKET_INSET - 3, left: BRACKET_INSET - 3, transform: [{ rotate: "45deg" }] },
  energyBottomRight: { bottom: BRACKET_INSET - 3, right: BRACKET_INSET - 3, transform: [{ rotate: "-45deg" }] },
  polaroidOuter: { flex: 1, alignItems: "center", justifyContent: "center", padding: 10 },
  polaroidFrame: {
    flex: 1,
    width: "100%",
    backgroundColor: "#fdfdfa",
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 36,
    borderRadius: 3,
    transform: [{ rotate: "-1.1deg" }],
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  polaroidInner: { flex: 1, borderRadius: 2, overflow: "hidden" },
});
