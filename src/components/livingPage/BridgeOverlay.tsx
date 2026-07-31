import React from "react";
import { StyleSheet } from "react-native";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";
import type { BridgeVisual } from "../../content/panelBridges";

// Story Direction v71/v76 — the visual element that straddles two same-row
// panels' shared border (see panelBridges.ts for which quest/beat pairs
// get one, and why). Drawn as a single absolutely-positioned SVG over the
// whole row, in a 0-100 x / 0-50 y viewBox where x=50 always lands exactly
// on the border between two flex:0.5 panels. Line-art placeholders, same
// "approximate now, revisit with real art later" treatment as the balloon
// clip-paths and the hexagon burst shipped earlier this session — none of
// these are meant to be final illustrations.
export default function BridgeOverlay({
  visual,
  rowHeight,
  accentColor,
}: {
  visual: BridgeVisual;
  rowHeight: number;
  accentColor: string;
}) {
  return (
    <Svg
      pointerEvents="none"
      style={StyleSheet.absoluteFillObject}
      width="100%"
      height={rowHeight}
      viewBox="0 0 100 50"
      preserveAspectRatio="none"
    >
      {visual === "flower" && (
        <>
          {/* Bloom: five petals as overlapping ellipses around a center,
              straddling x=50 so it reads as one flower, not two halves. */}
          {[0, 72, 144, 216, 288].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 50 + 7 * Math.cos(rad);
            const cy = 25 + 7 * Math.sin(rad);
            return (
              <Ellipse
                key={deg}
                cx={cx}
                cy={cy}
                rx={6}
                ry={4}
                transform={`rotate(${deg} ${cx} ${cy})`}
                fill={accentColor}
                fillOpacity={0.55}
                stroke={accentColor}
                strokeWidth={0.6}
              />
            );
          })}
          <Circle cx={50} cy={25} r={3.2} fill={accentColor} />
        </>
      )}

      {visual === "tornPhoto" && (
        // Jagged diagonal tear straight through the border, both sides
        // equally rough — "one case file, two people, torn down the
        // middle" per the design doc's own framing.
        <Path
          d="M46,0 L52,6 L45,11 L54,17 L44,23 L53,29 L46,35 L55,41 L48,47 L52,50"
          stroke={accentColor}
          strokeWidth={1.4}
          fill="none"
          strokeLinejoin="round"
        />
      )}

      {visual === "annotationMark" && (
        // A circled detail on each side, joined by one continuous
        // sweeping line crossing the border — "one long circling gesture."
        <>
          <Ellipse cx={28} cy={25} rx={10} ry={7} stroke={accentColor} strokeWidth={1.6} fill="none" />
          <Ellipse cx={72} cy={25} rx={10} ry={7} stroke={accentColor} strokeWidth={1.6} fill="none" />
          <Path
            d="M38,25 C43,18 57,32 62,25"
            stroke={accentColor}
            strokeWidth={1.2}
            fill="none"
            strokeDasharray="2,2"
          />
        </>
      )}

      {visual === "tornToClean" && (
        // Jagged on the left (archive/grief), resolving into a single
        // straight vertical line by the time it crosses into the right
        // (present) panel — the tear "healing" as it moves rightward.
        <Path
          d="M42,0 L52,6 L44,11 L53,17 L45,23 L51,28 L49,34 L50,50"
          stroke={accentColor}
          strokeWidth={1.4}
          fill="none"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}
