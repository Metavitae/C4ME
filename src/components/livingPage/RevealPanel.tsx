import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, type ViewStyle, type StyleProp } from "react-native";
import type { NarrativeSkin } from "../../types/models";
import { getSkinTheme } from "../../theme/skinThemes";

export type RevealDirection = "left" | "right" | "top" | "scale";
const TRAVEL = 48;

// Per-skin transition feel (Living Page Design Spec v1): Detective is a
// hard graphic snap (fast, no overshoot), Adventure is kinetic
// bounce-overshoot with an accent-color flash, Romance is a soft settle
// approximating an ink-wash bleed (no real shader/blur available, so this
// is a slower fade+scale rather than a literal watercolor effect).
export default function RevealPanel({
  narrativeSkin,
  direction,
  revealed,
  children,
  style,
}: {
  narrativeSkin: NarrativeSkin;
  direction: RevealDirection;
  revealed: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const theme = getSkinTheme(narrativeSkin);

  useEffect(() => {
    if (!revealed) return;
    if (narrativeSkin === "adventure") {
      Animated.timing(progress, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.back(1.6)),
        useNativeDriver: true,
      }).start();
      Animated.sequence([
        Animated.timing(flash, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(flash, { toValue: 0, duration: 260, useNativeDriver: true }),
      ]).start();
    } else if (narrativeSkin === "romance") {
      Animated.timing(progress, {
        toValue: 1,
        duration: 620,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed]);

  const translateX =
    direction === "left" || direction === "right"
      ? progress.interpolate({
          inputRange: [0, 1],
          outputRange: [direction === "left" ? -TRAVEL : TRAVEL, 0],
        })
      : 0;
  const translateY = direction === "top" ? progress.interpolate({ inputRange: [0, 1], outputRange: [-TRAVEL, 0] }) : 0;
  const scale =
    direction === "scale"
      ? progress.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] })
      : narrativeSkin === "romance"
      ? progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] })
      : 1;

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateX }, { translateY }, { scale }],
        },
      ]}
    >
      {children}
      {narrativeSkin === "adventure" && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFillObject,
            { backgroundColor: theme.accentColor, opacity: flash, borderRadius: 4 },
          ]}
        />
      )}
    </Animated.View>
  );
}
