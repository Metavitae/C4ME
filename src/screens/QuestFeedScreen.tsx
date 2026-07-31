import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, Dimensions } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import type { GenderVariantPref, NarrativeSkin, Quest } from "../types/models";
import { supabase } from "../lib/supabaseClient";
import { getCurrentUserRow } from "../lib/session";
import { resolveQuestText } from "../lib/genderVariant";
import { resolveSpeakerDisplay } from "../content/characterPortraits";
import { errorMessage } from "../lib/errors";
import { ARCHIVAL_BEATS } from "../content/archivalBeats";
import { getSkinTheme } from "../theme/skinThemes";
import { assembleLivingPage, type AssembledRow } from "../lib/livingPageAssembly";
import { assignRevealDirections, type RevealDirection } from "../lib/panelDirections";
import LivingPagePanel from "../components/livingPage/LivingPagePanel";
import RevealPanel from "../components/livingPage/RevealPanel";
import LivingPageTooltip from "../components/livingPage/LivingPageTooltip";
import BridgeOverlay from "../components/livingPage/BridgeOverlay";

type Props = NativeStackScreenProps<RootStackParamList, "QuestFeed">;

const REVEAL_MARGIN = 80;

export default function QuestFeedScreen({ navigation }: Props) {
  const [skin, setSkin] = useState<NarrativeSkin | null>(null);
  const [genderVariantPref, setGenderVariantPref] = useState<GenderVariantPref>("default");
  const [activeQuests, setActiveQuests] = useState<Quest[]>([]);
  const [completedQuests, setCompletedQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const theme = getSkinTheme(skin);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await getCurrentUserRow();
      setSkin(user?.narrative_skin_pref ?? null);
      setGenderVariantPref(user?.gender_variant_pref ?? "default");

      let questQuery = supabase.from("quests").select("*").eq("active_bool", true);
      if (user) questQuery = questQuery.eq("narrative_skin", user.narrative_skin_pref);
      const { data: quests, error: questError } = await questQuery.order("point_reward", { ascending: false });
      if (questError) throw questError;

      let completedIds = new Set<string>();
      // Identification quests review a past *capture* submission (see
      // IdentifySubmissionScreen — it pulls candidates from any approved
      // submission in the same narrative_skin, not a specific target quest).
      // That makes "at least one approved capture submission exists in this
      // skin" the real prerequisite. Without this gate, identification quests
      // could appear/open before any capture existed to review, opening into
      // a dead "No submissions yet" end (Story Direction v64 #1).
      let hasApprovedCapture = false;
      if (user) {
        const { data: submissions, error: subsError } = await supabase
          .from("submissions")
          .select("quest_id, status")
          .eq("user_id", user.id)
          .eq("status", "approved");
        if (subsError) throw subsError;
        completedIds = new Set((submissions ?? []).map((s) => s.quest_id));
        const captureQuestIds = new Set(
          (quests ?? []).filter((q) => q.quest_type === "capture").map((q) => q.id)
        );
        hasApprovedCapture = (submissions ?? []).some((s) => captureQuestIds.has(s.quest_id));
      }

      // Resolved once, here, rather than in every downstream component —
      // LivingPagePanel just reads title/description/after_submit_text
      // (it does still take genderVariantPref itself, for the SpeakerTag
      // name/portrait swap — see resolveSpeakerDisplay).
      const pref = user?.gender_variant_pref ?? "default";
      const all = (quests ?? [])
        .filter((q) => q.quest_type !== "identification" || hasApprovedCapture)
        .map((q) => ({ ...q, ...resolveQuestText(q, pref) }));
      setActiveQuests(all.filter((q) => !completedIds.has(q.id)));
      setCompletedQuests(all.filter((q) => completedIds.has(q.id)));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows: AssembledRow[] = useMemo(() => {
    if (!skin) return [];
    return assembleLivingPage({
      skin,
      activeQuests,
      completedQuests,
      storyAssets: skin === "romance" ? ARCHIVAL_BEATS : [],
    });
  }, [skin, activeQuests, completedQuests]);

  const directionByPanelId = useMemo(() => {
    const flatIds = rows.flat().map((p) => p.id);
    const directions = assignRevealDirections(flatIds.length);
    const map: Record<string, RevealDirection> = {};
    flatIds.forEach((id, i) => (map[id] = directions[i]));
    return map;
  }, [rows]);

  // Scroll-triggered reveal (Panel Reveal Animation addendum v2/v3): rows
  // stack top-to-bottom, so once the earliest still-hidden row isn't yet on
  // screen, every row after it is guaranteed hidden too — checking only the
  // frontier row per scroll tick (instead of every row) keeps this cheap.
  const rowRefs = useRef<Map<number, View>>(new Map());
  const revealCursor = useRef(0);
  const [revealedRows, setRevealedRows] = useState<Set<number>>(new Set());

  const checkReveals = useCallback(() => {
    const windowHeight = Dimensions.get("window").height;
    const tryNext = () => {
      const idx = revealCursor.current;
      if (idx >= rows.length) return;
      const ref = rowRefs.current.get(idx);
      if (!ref) return;
      ref.measure((_x, _y, _width, _height, _pageX, pageY) => {
        if (pageY < windowHeight - REVEAL_MARGIN) {
          setRevealedRows((prev) => {
            if (prev.has(idx)) return prev;
            const next = new Set(prev);
            next.add(idx);
            return next;
          });
          revealCursor.current = idx + 1;
          tryNext();
        }
      });
    };
    tryNext();
  }, [rows.length]);

  useEffect(() => {
    rowRefs.current.clear();
    revealCursor.current = 0;
    setRevealedRows(new Set());
    const t = setTimeout(checkReveals, 50);
    return () => clearTimeout(t);
  }, [rows, checkReveals]);

  const handlePressQuest = (panel: (typeof rows)[number][number]) => {
    const quest = panel.quest;
    if (!quest) return;
    if (quest.quest_type === "identification") {
      navigation.navigate("Identify", { questId: quest.id });
      return;
    }
    const speakerDisplay = resolveSpeakerDisplay(quest.speaker, genderVariantPref);
    navigation.navigate("Capture", {
      questId: quest.id,
      targetHint: quest.target_hint as string,
      speaker: speakerDisplay.displayName,
      speakerPortrait: speakerDisplay.portrait,
      narrativeSkin: quest.narrative_skin,
    });
  };

  const handlePressStoryAsset = (panel: (typeof rows)[number][number]) => {
    if (panel.beat) navigation.navigate("ArchivalBeat", { beatId: panel.beat.id });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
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
          Quests
        </Text>
        <Pressable onPress={() => navigation.navigate("Profile")}>
          <Text style={[styles.profileLink, { color: theme.accentColor }]}>Profile →</Text>
        </Pressable>
      </View>

      {loading && <Text style={{ color: theme.textColor, paddingHorizontal: 20 }}>Loading quests…</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
      {!loading && !error && rows.length === 0 && (
        <Text style={[styles.empty, { color: theme.textColor }]}>No active quests for your skin yet.</Text>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        onScroll={checkReveals}
        scrollEventThrottle={100}
        onContentSizeChange={checkReveals}
      >
        {skin && <LivingPageTooltip narrativeSkin={skin} />}
        {rows.map((row, rowIndex) => {
          const revealed = revealedRows.has(rowIndex);
          const bridgeVisual = row[0]?.bridgeId && row[0].bridgeId === row[1]?.bridgeId ? row[0].bridgeVisual : undefined;
          return (
            <View
              key={rowIndex}
              ref={(node) => {
                if (node) rowRefs.current.set(rowIndex, node);
              }}
              style={styles.row}
            >
              {row.map((panel) => (
                <RevealPanel
                  key={panel.id}
                  narrativeSkin={skin as NarrativeSkin}
                  direction={directionByPanelId[panel.id] ?? "scale"}
                  revealed={revealed}
                  style={{ flex: panel.flex }}
                >
                  <LivingPagePanel
                    panel={panel}
                    narrativeSkin={skin as NarrativeSkin}
                    genderVariantPref={genderVariantPref}
                    onPressQuest={handlePressQuest}
                    onPressStoryAsset={handlePressStoryAsset}
                  />
                </RevealPanel>
              ))}
              {/* Story Direction v71/v76 — the bridge visual straddles both
                  panels' shared border; only shown once the row itself has
                  revealed, same paired-reveal beat as the panels under it. */}
              {bridgeVisual && revealed && (
                <BridgeOverlay visual={bridgeVisual} rowHeight={row[0].height} accentColor={theme.accentColor} />
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    marginBottom: 12,
  },
  title: { fontSize: 28, fontWeight: "700" },
  profileLink: { fontSize: 14, fontWeight: "600" },
  empty: { opacity: 0.6, marginTop: 24, textAlign: "center", paddingHorizontal: 20 },
  error: { color: "#b00020", marginTop: 12, textAlign: "center", paddingHorizontal: 20 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 32 },
  row: { flexDirection: "row", gap: 8, marginBottom: 8 },
});
