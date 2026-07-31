import type { Quest } from "../types/models";
import type { ArchivalBeat } from "../content/archivalBeats";
import { getPageTemplates, type SlotKind } from "../content/pageTemplates";
import { PANEL_BRIDGES, type BridgeVisual } from "../content/panelBridges";
import type { NarrativeSkin } from "../types/models";

export interface AssembledPanel {
  id: string;
  kind: SlotKind;
  flex: number;
  height: number;
  borderless?: boolean;
  colorWash?: boolean;
  pageIndex: number;
  quest?: Quest;
  completed?: boolean;
  beat?: ArchivalBeat;
  // Story Direction v71/v76 — set when this panel is one half of a
  // same-row bridge pairing (see panelBridges.ts). Both panels in the pair
  // share `bridgeId`; the row-level renderer uses it to draw one visual
  // element straddling their shared border.
  bridgeId?: string;
  bridgeVisual?: BridgeVisual;
  bridgeSide?: "left" | "right";
}

// Walks each skin's fixed page templates (src/content/pageTemplates.ts) in
// rotation, mechanically slotting the founder's existing ordered quest list
// into them — the "lean approach" from the v40 feasibility findings, not a
// dynamic packing algorithm. `message` slots reserve (peek, don't dequeue)
// the next active quest so the `quest` slot that follows renders the SAME
// quest; a `quest` slot with no pending reservation just dequeues directly
// (a standalone splash panel), which is an intentional, expected case, not
// a fallback.
export type AssembledRow = AssembledPanel[];

export function assembleLivingPage({
  skin,
  activeQuests,
  completedQuests,
  storyAssets,
}: {
  skin: NarrativeSkin;
  activeQuests: Quest[];
  completedQuests: Quest[];
  storyAssets: ArchivalBeat[];
}): AssembledRow[] {
  const templates = getPageTemplates(skin);
  const activeQueue = [...activeQuests];
  const completedQueue = [...completedQuests];
  const storyQueue = [...storyAssets];
  const rows: AssembledRow[] = [];
  let panelCount = 0;

  // Story Direction v71/v76 — pull known bridge pairs (panelBridges.ts) out
  // of their normal queues *before* the per-template walk below, so both
  // members land together in one dedicated row instead of wherever the
  // queue-order/template-rotation happens to put them. Prepended ahead of
  // page 0 rather than left at their natural queue position — with only
  // 1-2 pairs per skin, surfacing them first is simpler than threading
  // "resume normal order after this row" through the walk below, and it's
  // an intentional highlight, not a display-order accident.
  const takeQuestByExactTitle = (
    title: string
  ): { quest: Quest; completed: boolean } | undefined => {
    let idx = activeQueue.findIndex((q) => q.title === title);
    if (idx !== -1) return { quest: activeQueue.splice(idx, 1)[0], completed: false };
    idx = completedQueue.findIndex((q) => q.title === title);
    if (idx !== -1) return { quest: completedQueue.splice(idx, 1)[0], completed: true };
    return undefined;
  };
  const takeBeatById = (beatId: string): ArchivalBeat | undefined => {
    const idx = storyQueue.findIndex((b) => b.id === beatId);
    return idx !== -1 ? storyQueue.splice(idx, 1)[0] : undefined;
  };

  for (const bridge of PANEL_BRIDGES[skin] ?? []) {
    const resolveMember = (member: { questTitle?: string; beatId?: string }) => {
      if (member.questTitle) return takeQuestByExactTitle(member.questTitle);
      if (member.beatId) return takeBeatById(member.beatId);
      return undefined;
    };
    const left = resolveMember(bridge.left);
    const right = resolveMember(bridge.right);
    // Both members must actually be present for this player (e.g. the
    // active-vs-completed queues already reflect what's unlocked) — if
    // either is missing, skip the bridge and let both items (if any were
    // found) fall back into their normal queue for the walk below, rather
    // than half-render a bridge with an empty side.
    if (!left || !right) {
      if (left && "quest" in left) (left.completed ? completedQueue : activeQueue).push(left.quest);
      if (right && "quest" in right) (right.completed ? completedQueue : activeQueue).push(right.quest);
      if (left && "image" in left) storyQueue.push(left);
      if (right && "image" in right) storyQueue.push(right);
      continue;
    }

    const toPanel = (
      resolved: { quest: Quest; completed: boolean } | ArchivalBeat,
      side: "left" | "right"
    ): AssembledPanel => {
      const id = `bridge-${bridge.id}-${panelCount++}`;
      if ("quest" in resolved) {
        return {
          id,
          kind: "quest",
          flex: 0.5,
          height: 210,
          pageIndex: 0,
          quest: resolved.quest,
          completed: resolved.completed,
          bridgeId: bridge.id,
          bridgeVisual: bridge.visual,
          bridgeSide: side,
        };
      }
      return {
        id,
        kind: "storyAsset",
        flex: 0.5,
        height: 210,
        pageIndex: 0,
        beat: resolved,
        bridgeId: bridge.id,
        bridgeVisual: bridge.visual,
        bridgeSide: side,
      };
    };

    rows.push([toPanel(left, "left"), toPanel(right, "right")]);
  }

  let pendingReservedQuest: Quest | null = null;
  let pageIndex = 0;
  const HARD_PAGE_CAP = 200; // safety valve, not an expected real limit

  const remaining = () => activeQueue.length + completedQueue.length + storyQueue.length;

  while (remaining() > 0 && pageIndex < HARD_PAGE_CAP) {
    const template = templates[pageIndex % templates.length];
    let consumedThisPage = 0;

    for (const templateRow of template.rows) {
      const outputRow: AssembledRow = [];

      for (const slot of templateRow) {
        const id = `page${pageIndex}-${panelCount}`;

        if (slot.kind === "divider") {
          outputRow.push({ id, kind: "divider", flex: slot.flex, height: slot.height, colorWash: slot.colorWash, pageIndex });
          panelCount++;
          continue;
        }

        if (slot.kind === "message") {
          const next = activeQueue[0];
          if (!next) continue; // nothing to tease — omit this slot
          pendingReservedQuest = next;
          outputRow.push({
            id,
            kind: "message",
            flex: slot.flex,
            height: slot.height,
            borderless: slot.borderless,
            pageIndex,
            quest: next,
          });
          panelCount++;
          consumedThisPage++;
          continue;
        }

        if (slot.kind === "quest") {
          let quest: Quest | undefined;
          let completed = false;
          if (pendingReservedQuest) {
            quest = pendingReservedQuest;
            pendingReservedQuest = null;
            activeQueue.shift();
          } else if (activeQueue.length > 0) {
            quest = activeQueue.shift();
          } else if (completedQueue.length > 0) {
            quest = completedQueue.shift();
            completed = true;
          }
          if (!quest) continue;
          outputRow.push({
            id,
            kind: "quest",
            flex: slot.flex,
            height: slot.height,
            borderless: slot.borderless,
            colorWash: slot.colorWash,
            pageIndex,
            quest,
            completed,
          });
          panelCount++;
          consumedThisPage++;
          continue;
        }

        if (slot.kind === "storyAsset") {
          const beat = storyQueue.shift();
          if (!beat) continue;
          outputRow.push({ id, kind: "storyAsset", flex: slot.flex, height: slot.height, pageIndex, beat });
          panelCount++;
          consumedThisPage++;
        }
      }

      if (outputRow.length > 0) rows.push(outputRow);
    }

    // A page that consumed nothing real (all fallback dividers) means the
    // queues are exhausted in a way this template can't fill — stop rather
    // than emitting empty pages forever.
    if (consumedThisPage === 0) break;
    pageIndex++;
  }

  return rows;
}
