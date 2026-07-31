// Anonymous device auth for MVP (per Direct Instructions: "Auth (anonymous/
// device auth OK for MVP)"). auth.uid() is reused as both the users.id and
// device_id — one stable identity per install, matching the RLS policies in
// sql/schema.sql (auth.uid() = id).

import { supabase } from "./supabaseClient";
import type { GenderVariantPref, NarrativeSkin, User } from "../types/models";

export async function getOrCreateUserId(): Promise<string> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData.session) {
    return sessionData.session.user.id;
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  if (!data.session) throw new Error("[session] Anonymous sign-in returned no session.");
  return data.session.user.id;
}

export async function getCurrentUserRow(): Promise<User | null> {
  const userId = await getOrCreateUserId();
  const { data, error } = await supabase.from("users").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function upsertUserOnboarding(
  narrativeSkin: NarrativeSkin,
  genderVariantPref: GenderVariantPref
): Promise<User> {
  const userId = await getOrCreateUserId();
  const { data, error } = await supabase
    .from("users")
    .upsert(
      {
        id: userId,
        device_id: userId,
        display_name: `Player-${userId.slice(0, 6)}`,
        narrative_skin_pref: narrativeSkin,
        gender_variant_pref: genderVariantPref,
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}
