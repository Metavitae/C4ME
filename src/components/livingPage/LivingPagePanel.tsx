import React, { useEffect, useState } from "react";
import { View, Text, Image, ImageBackground, Pressable, StyleSheet } from "react-native";
import Svg, { ClipPath, Defs, Ellipse, Circle, Path, Image as SvgImage } from "react-native-svg";
import type { AssembledPanel } from "../../lib/livingPageAssembly";
import type { GenderVariantPref, NarrativeSkin } from "../../types/models";
import { getSkinTheme } from "../../theme/skinThemes";
import { TEXT_CONTAINERS, resolveTextContainer, type BalloonClipShape } from "../../content/textContainers";
import { resolveSpeakerDisplay } from "../../content/characterPortraits";
import SpeakerTag from "../SpeakerTag";

// Story Direction v65 fix for issue #2 — see the BalloonClipShape comment in
// textContainers.ts for why these can't be derived from the JPEG pixels
// automatically. react-native-svg's ClipPath doesn't implement
// clipPathUnits="objectBoundingBox" (not in its prop types, silently
// ignored at runtime), so these are authored directly in a 0-100 viewBox
// unit space shared with the <Svg viewBox="0 0 100 100"> that renders them
// — each shape a union of the listed primitives, inset slightly inside the
// asset's drawn line on purpose (crop a hair of interior margin, never
// expose background past the outline).
function BalloonClipDefs({ shapeId, shape }: { shapeId: string; shape: BalloonClipShape }) {
  return (
    <Defs>
      <ClipPath id={shapeId}>
        {shape === "oval" && (
          <>
            <Ellipse cx={50} cy={42} rx={42} ry={34} />
            <Path d="M60,62 L74,62 L66,84 Z" />
          </>
        )}
        {shape === "cloud" && (
          <>
            <Ellipse cx={50} cy={42} rx={36} ry={26} />
            <Circle cx={32} cy={30} r={14} />
            <Circle cx={50} cy={20} r={15} />
            <Circle cx={68} cy={28} r={15} />
            <Circle cx={20} cy={45} r={13} />
            <Circle cx={78} cy={42} r={14} />
            <Circle cx={32} cy={62} r={12} />
            <Circle cx={55} cy={64} r={12} />
            <Circle cx={34} cy={72} r={3.5} />
            <Circle cx={28} cy={78} r={2.2} />
            <Circle cx={24} cy={82} r={1.2} />
          </>
        )}
        {shape === "burst" && (
          // 12-point star, alternating outer/inner radius — approximate
          // stopgap for the radiating-burst hexagon (v69), not a traced
          // match to the asset's actual spike count/angles.
          <Path d="M50.0,1.0 L58.3,17.1 L73.5,7.3 L72.6,25.4 L90.7,24.5 L80.9,39.7 L97.0,48.0 L80.9,56.3 L90.7,71.5 L72.6,70.6 L73.5,88.7 L58.3,78.9 L50.0,95.0 L41.7,78.9 L26.5,88.7 L27.4,70.6 L9.3,71.5 L19.1,56.3 L3.0,48.0 L19.1,39.7 L9.3,24.5 L27.4,25.4 L26.5,7.3 L41.7,17.1 Z" />
        )}
      </ClipPath>
    </Defs>
  );
}

export default function LivingPagePanel({
  panel,
  narrativeSkin,
  genderVariantPref,
  onPressQuest,
  onPressStoryAsset,
}: {
  panel: AssembledPanel;
  narrativeSkin: NarrativeSkin;
  genderVariantPref: GenderVariantPref;
  onPressQuest: (panel: AssembledPanel) => void;
  onPressStoryAsset: (panel: AssembledPanel) => void;
}) {
  const theme = getSkinTheme(narrativeSkin);
  const wash = panel.colorWash;

  if (panel.kind === "divider") {
    return (
      <View
        style={[
          styles.divider,
          { height: panel.height, backgroundColor: wash ? theme.accentColor : theme.secondaryAccentColor },
        ]}
      />
    );
  }

  if (panel.kind === "message" && panel.quest) {
    // The message panel is the "full quest-detail" render location (Story
    // Direction v54) — text_presentation_type picks a dialogue-balloon
    // asset here instead of the uniform narration caption box, wherever a
    // real asset exists for that skin+speaker+type combination.
    const resolvedBalloon = !panel.borderless
      ? resolveTextContainer(narrativeSkin, panel.quest.speaker, panel.quest.text_presentation_type)
      : undefined;
    const narrationBox =
      resolvedBalloon?.image ?? (!panel.borderless ? TEXT_CONTAINERS[narrativeSkin]?.narration : undefined);

    if (narrationBox && resolvedBalloon?.clipShape) {
      // Clipped path: the balloon's own outline becomes the panel's visible
      // boundary (v65 fix), rather than the JPEG's full square canvas.
      const clipId = `balloon-clip-${panel.id}`;
      return (
        <View style={[styles.messageBox, { height: panel.height, paddingTop: 24, paddingLeft: 16 }]}>
          <Svg
            width="100%"
            height={panel.height}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFillObject}
          >
            <BalloonClipDefs shapeId={clipId} shape={resolvedBalloon.clipShape} />
            <SvgImage
              href={narrationBox}
              x={0}
              y={0}
              width={100}
              height={100}
              preserveAspectRatio="none"
              clipPath={`url(#${clipId})`}
            />
          </Svg>
          <RevealedMessageText text={panel.quest.description} color={theme.textColor} />
        </View>
      );
    }

    if (narrationBox) {
      return (
        <ImageBackground
          source={narrationBox}
          resizeMode="stretch"
          style={[
            styles.messageBox,
            { height: panel.height, paddingTop: 24, paddingLeft: 16 },
            resolvedBalloon?.intensified && { borderWidth: 3, borderColor: theme.accentColor, borderRadius: 4 },
          ]}
          imageStyle={styles.messageBoxImage}
        >
          <RevealedMessageText text={panel.quest.description} color={theme.textColor} />
        </ImageBackground>
      );
    }

    return (
      <View
        style={[
          styles.messageBox,
          { height: panel.height },
          panel.borderless
            ? { backgroundColor: "transparent" }
            : {
                backgroundColor: theme.cardBackground,
                borderWidth: theme.cardBorderWidth,
                borderColor: theme.cardBorderColor,
                borderRadius: theme.cardBorderRadius,
              },
        ]}
      >
        <RevealedMessageText text={panel.quest.description} color={theme.textColor} />
      </View>
    );
  }

  if (panel.kind === "storyAsset" && panel.beat) {
    return (
      <Pressable style={[styles.storyAsset, { height: panel.height }]} onPress={() => onPressStoryAsset(panel)}>
        <Image source={panel.beat.image} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        <View style={styles.storyAssetOverlay}>
          <Text style={styles.storyAssetLabel}>A message arrived</Text>
          <Text style={styles.storyAssetTitle}>{panel.beat.title}</Text>
        </View>
      </Pressable>
    );
  }

  if (panel.kind === "quest" && panel.quest) {
    const quest = panel.quest;
    const speakerDisplay = resolveSpeakerDisplay(quest.speaker, genderVariantPref);
    if (panel.completed) {
      // No scene art confirmed yet (Phase 4 blocker) — a themed color-block
      // stands in for "becomes part of the artwork" until that's resolved.
      return (
        <View
          style={[
            styles.completedPanel,
            { height: panel.height, backgroundColor: theme.secondaryAccentColor },
          ]}
        >
          <Text style={styles.completedLabel} numberOfLines={2}>
            {quest.title}
          </Text>
        </View>
      );
    }
    return (
      <Pressable
        style={[
          styles.questPanel,
          { height: panel.height },
          panel.borderless
            ? { backgroundColor: "transparent" }
            : {
                backgroundColor: wash ? theme.accentColor : theme.cardBackground,
                borderWidth: theme.cardBorderWidth,
                borderColor: theme.cardBorderColor,
                borderRadius: theme.cardBorderRadius,
              },
        ]}
        onPress={() => onPressQuest(panel)}
      >
        <SpeakerTag speaker={speakerDisplay.displayName} portrait={speakerDisplay.portrait} light={wash} />
        <Text
          style={[styles.questTitle, { color: wash ? "#fff" : theme.textColor }]}
          numberOfLines={panel.height > 160 ? 3 : 2}
        >
          {quest.title}
        </Text>
        {panel.height > 130 && (
          <Text style={[styles.questDesc, { color: wash ? "#fff" : theme.textColor }]} numberOfLines={2}>
            {quest.description}
          </Text>
        )}
        <Text style={[styles.questReward, { color: wash ? "#fff" : theme.accentColor }]}>
          +{quest.point_reward} pts
        </Text>
      </Pressable>
    );
  }

  return null;
}

// Message panels reveal their caption a beat after the panel itself lands
// (Design Spec: "panel first (empty/quiet), then the text fades in half a
// second later"), so the arrival and the text feel like two separate beats.
function RevealedMessageText({ text, color }: { text: string; color: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 500);
    return () => clearTimeout(t);
  }, []);
  return (
    <Text style={[styles.messageText, { color, opacity: shown ? 0.85 : 0 }]} numberOfLines={4}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  divider: { width: "100%", borderRadius: 4 },
  messageBox: { width: "100%", padding: 10, justifyContent: "center" },
  // Extra top padding keeps text clear of the drawn folded-corner flourish
  // in the top-left of the Romance narration-box art.
  messageBoxImage: { borderRadius: 4 },
  messageText: { fontSize: 12, fontStyle: "italic", lineHeight: 16 },
  storyAsset: { width: "100%", borderRadius: 8, overflow: "hidden", justifyContent: "flex-end" },
  storyAssetOverlay: { backgroundColor: "rgba(0,0,0,0.45)", padding: 10 },
  storyAssetLabel: { color: "#fff", fontSize: 10, fontWeight: "700", opacity: 0.8, textTransform: "uppercase" },
  storyAssetTitle: { color: "#fff", fontSize: 15, fontWeight: "700", marginTop: 2 },
  questPanel: { width: "100%", padding: 10, justifyContent: "flex-start" },
  questTitle: { fontSize: 14, fontWeight: "700", marginTop: 2 },
  questDesc: { fontSize: 12, opacity: 0.75, marginTop: 4, flexShrink: 1 },
  questReward: { fontSize: 12, fontWeight: "700", marginTop: "auto" },
  completedPanel: { width: "100%", borderRadius: 8, padding: 10, justifyContent: "flex-end", opacity: 0.85 },
  completedLabel: { color: "#fff", fontSize: 12, fontWeight: "700", opacity: 0.9 },
});
