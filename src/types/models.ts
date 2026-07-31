// C4ME MVP data model — 6 entities. Mirrors the Postgres schema described in
// "C4ME - Direct Instructions for CC.md". Keep this file in sync with the DB.

export type NarrativeSkin = "detective" | "adventure" | "romance";
export type CaptureType = "photo" | "video" | "audio_ambient";
export type QuestType = "capture" | "identification";
// Governs which DIALOGUE_BALLOONS asset (if any) replaces the default
// narration/dialogue rendering for this row — see the resolver in
// src/content/textContainers.ts. 'dialogue_standard' is the fallback.
export type TextPresentationType =
  | "dialogue_standard"
  | "dialogue_thought"
  | "dialogue_instability"
  | "dialogue_whispered"
  | "dialogue_realization"
  | "intimate";
export type SubmissionStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "flagged_for_review";
export type VisionStatus = "pass" | "flag" | "fail";
// Which of the skin's two playable characters a submission was captured as.
// protagonist = the grounded human role in every skin; counterpart =
// Sentinel (Detective) / the astronomer (Adventure) / the director (Romance).
export type PlayedAs = "protagonist" | "counterpart";
export type BuyerBatchStatus = "draft" | "sent";
// Single global toggle (Story Direction v52) selecting which pre-written
// variant displays for every opposite-gender NPC at once (Robert<->Mariana,
// Voss Emma<->Paul, Priya<->Arav, director Elon<->Noa) — one player choice,
// not per-character. See src/lib/genderVariant.ts for the render resolver.
export type GenderVariantPref = "default" | "variant";

export interface User {
  id: string;
  display_name: string;
  device_id: string;
  points_balance: number;
  narrative_skin_pref: NarrativeSkin;
  gender_variant_pref: GenderVariantPref;
  created_at: string;
  banned_flag: boolean;
}

// Only the fields that actually differ from the default title/description/
// after_submit_text for this row, keyed by gender_variant_pref = 'variant'.
// Most rows have none at all (Sentinel never swaps; several rows are pure
// first-person text with no third-person pronoun either way) — null, not
// an oversight. See sql/migrations/005_gender_variant.sql for provenance.
export interface QuestVariantText {
  title?: string;
  description?: string;
  after_submit_text?: string;
}

export interface Quest {
  id: string;
  title: string;
  narrative_skin: NarrativeSkin;
  description: string;
  quest_type: QuestType;
  // Null when quest_type is "identification" — that action reviews an
  // existing submission rather than capturing a new one.
  capture_type: CaptureType | null;
  target_hint: string | null;
  // Display name of the narrating character (e.g. "Robert", "Priya") and
  // which of the skin's two playable characters they are. Flavor-only —
  // doesn't gate anything, since real character-select UI doesn't exist yet.
  speaker: string;
  played_as: PlayedAs;
  after_submit_text: string;
  text_presentation_type: TextPresentationType;
  variant_text: QuestVariantText | null;
  point_reward: number;
  geo_constraint: { lat: number; lon: number; radius_m: number } | null;
  active_bool: boolean;
  expires_at: string | null;
}

export interface Submission {
  id: string;
  user_id: string;
  quest_id: string;
  media_type: CaptureType;
  storage_path: string; // blurred media only — never the raw capture
  gps_lat: number;
  gps_lon: number;
  device_timestamp: string;
  played_as: PlayedAs;
  auto_blur_applied: boolean;
  auto_vision_status: VisionStatus;
  auto_vision_confidence: number; // 0-1
  status: SubmissionStatus;
  reviewed_by: string | null; // "system" | founder identifier | null
  points_awarded: number;
}

// Table exists for the schema; UI/flow deferred until real user volume exists.
export interface PeerReview {
  id: string;
  submission_id: string;
  reviewer_user_id: string;
  vote: "approve" | "reject";
  created_at: string;
}

// Identifying a detail in one of the player's own prior submissions,
// narratively framed as playing a counterpart character. Genuinely separate
// from PeerReview above — this is compensable, revenue-tied labeling work.
export interface Identification {
  id: string;
  quest_id: string;
  submission_id: string;
  identifying_user_id: string;
  label: string;
  points_awarded: number;
  created_at: string;
}

export interface PointsLedgerEntry {
  id: string;
  user_id: string;
  submission_id: string | null;
  delta: number;
  reason: string;
  balance_after: number;
  created_at: string;
}

// Schema only for MVP — no export logic yet.
export interface BuyerBatch {
  id: string;
  batch_name: string;
  buyer_org: string;
  submission_ids: string[];
  export_format: string;
  exported_at: string | null;
  status: BuyerBatchStatus;
}
