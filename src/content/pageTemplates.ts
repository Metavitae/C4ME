import type { NarrativeSkin } from "../types/models";

// Hand-authored fixed page templates (the "lean approach" from the v40
// feasibility findings, confirmed in the Living Page Design Spec v1) —
// deliberately NOT a dynamic masonry/packing algorithm. Each template is a
// sequence of rows; each row holds one or more slots that share that row's
// height. Irregular sizing (Moebius-style: splash panels next to small
// ones, never a uniform grid) comes from varying `flex` (width share within
// a row) and `height` per row, authored by hand per skin.
//
// `message` slots don't carry their own content — the assembly logic in
// QuestFeedScreen peeks the next active quest and reserves it for the
// `quest` slot that follows, rendering that quest's `description` as the
// teaser caption. A `quest` slot with no preceding reservation just renders
// the next active quest directly (a standalone splash panel) — both are
// valid, not a fallback case.
export type SlotKind = "quest" | "message" | "divider" | "storyAsset";

export interface PanelSlot {
  kind: SlotKind;
  flex: number;
  height: number;
  borderless?: boolean;
  colorWash?: boolean;
}

export type PageRow = PanelSlot[];

export interface PageTemplate {
  id: string;
  rows: PageRow[];
}

const detective: PageTemplate[] = [
  {
    id: "detective-a",
    rows: [
      [{ kind: "message", flex: 1, height: 64 }],
      [{ kind: "quest", flex: 1, height: 250 }],
      [
        { kind: "message", flex: 0.42, height: 120 },
        { kind: "quest", flex: 0.58, height: 120 },
      ],
      [{ kind: "divider", flex: 1, height: 34, colorWash: true }],
      [
        { kind: "quest", flex: 0.5, height: 150 },
        { kind: "quest", flex: 0.5, height: 150 },
      ],
    ],
  },
  {
    id: "detective-b",
    rows: [
      [
        { kind: "quest", flex: 0.62, height: 190 },
        { kind: "message", flex: 0.38, height: 190, borderless: true },
      ],
      [{ kind: "storyAsset", flex: 1, height: 210 }],
      [{ kind: "divider", flex: 1, height: 30 }],
      [
        { kind: "message", flex: 0.4, height: 100 },
        { kind: "quest", flex: 0.6, height: 100 },
      ],
    ],
  },
  {
    id: "detective-c",
    rows: [
      [{ kind: "quest", flex: 1, height: 140 }],
      [
        { kind: "quest", flex: 0.34, height: 140, borderless: true },
        { kind: "message", flex: 0.33, height: 140 },
        { kind: "quest", flex: 0.33, height: 140 },
      ],
      [{ kind: "divider", flex: 1, height: 34, colorWash: true }],
      [{ kind: "message", flex: 1, height: 60 }],
      [{ kind: "quest", flex: 1, height: 230 }],
    ],
  },
];

const adventure: PageTemplate[] = [
  {
    id: "adventure-a",
    rows: [
      [{ kind: "quest", flex: 1, height: 260 }],
      [{ kind: "divider", flex: 1, height: 30, colorWash: true }],
      [
        { kind: "message", flex: 0.34, height: 130 },
        { kind: "quest", flex: 0.66, height: 130 },
      ],
      [
        { kind: "quest", flex: 0.5, height: 130 },
        { kind: "quest", flex: 0.5, height: 130, borderless: true },
      ],
    ],
  },
  {
    id: "adventure-b",
    rows: [
      [{ kind: "message", flex: 1, height: 56 }],
      [
        { kind: "quest", flex: 0.55, height: 200 },
        { kind: "storyAsset", flex: 0.45, height: 200 },
      ],
      [{ kind: "divider", flex: 1, height: 28 }],
      [
        { kind: "quest", flex: 0.33, height: 150 },
        { kind: "message", flex: 0.34, height: 150, borderless: true },
        { kind: "quest", flex: 0.33, height: 150 },
      ],
    ],
  },
  {
    id: "adventure-c",
    rows: [
      [
        { kind: "quest", flex: 0.6, height: 180 },
        { kind: "message", flex: 0.4, height: 180 },
      ],
      [{ kind: "quest", flex: 1, height: 240, colorWash: true }],
      [{ kind: "divider", flex: 1, height: 30, colorWash: true }],
      [{ kind: "quest", flex: 1, height: 140 }],
    ],
  },
];

const romance: PageTemplate[] = [
  {
    id: "romance-a",
    rows: [
      [{ kind: "storyAsset", flex: 1, height: 240 }],
      [{ kind: "divider", flex: 1, height: 32, colorWash: true }],
      [
        { kind: "message", flex: 0.45, height: 120, borderless: true },
        { kind: "quest", flex: 0.55, height: 120 },
      ],
      [{ kind: "quest", flex: 1, height: 190 }],
    ],
  },
  {
    id: "romance-b",
    rows: [
      [{ kind: "message", flex: 1, height: 66, borderless: true }],
      [{ kind: "quest", flex: 1, height: 230 }],
      [
        { kind: "quest", flex: 0.5, height: 140 },
        { kind: "quest", flex: 0.5, height: 140 },
      ],
      [{ kind: "divider", flex: 1, height: 30 }],
    ],
  },
  {
    id: "romance-c",
    rows: [
      [
        { kind: "quest", flex: 0.58, height: 200 },
        { kind: "message", flex: 0.42, height: 200, borderless: true },
      ],
      [{ kind: "divider", flex: 1, height: 32, colorWash: true }],
      [{ kind: "storyAsset", flex: 1, height: 210 }],
      [{ kind: "message", flex: 1, height: 60 }],
      [{ kind: "quest", flex: 1, height: 150 }],
    ],
  },
];

const TEMPLATES_BY_SKIN: Record<NarrativeSkin, PageTemplate[]> = {
  detective,
  adventure,
  romance,
};

export function getPageTemplates(skin: NarrativeSkin): PageTemplate[] {
  return TEMPLATES_BY_SKIN[skin];
}
