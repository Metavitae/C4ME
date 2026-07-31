import type { GenderVariantPref, Quest } from "../types/models";

// Story Direction v52/v53: applies the player's single global
// gender_variant_pref to a quest row's displayed text. Falls back to the
// default column for any field variant_text doesn't override (most rows
// override nothing at all — see sql/migrations/005_gender_variant.sql).
export function resolveQuestText(
  quest: Pick<Quest, "title" | "description" | "after_submit_text" | "variant_text">,
  pref: GenderVariantPref
): { title: string; description: string; after_submit_text: string } {
  const variant = pref === "variant" ? quest.variant_text : null;
  return {
    title: variant?.title ?? quest.title,
    description: variant?.description ?? quest.description,
    after_submit_text: variant?.after_submit_text ?? quest.after_submit_text,
  };
}
