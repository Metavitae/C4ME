// Thin client wrapper around the "vision-check" Supabase Edge Function.
//
// Moved off the client on 2026-07-23: this file used to call OpenRouter and
// Cloudflare Workers AI directly with OPENROUTER_API_KEY / CLOUDFLARE_ACCOUNT_ID
// / CLOUDFLARE_API_TOKEN read from process.env. Two problems with that — (1)
// Expo only bundles EXPO_PUBLIC_-prefixed env vars into the client, so those
// reads were always undefined on device, and (2) even prefixing them would
// have shipped real secrets inside a decompileable app bundle. The real
// provider-calling logic (allowlist, prompt, both provider implementations)
// now lives server-side in supabase/functions/vision-check/index.ts, where
// the secrets stay in Supabase's own secrets manager.
//
// This file no longer makes any outbound calls to OpenRouter or Cloudflare.

import { supabase } from "./supabaseClient";

export type AllowedProvider = "openrouter" | "cloudflare_workers_ai";

export const VISION_CONFIDENCE_THRESHOLD = 0.75;

interface VisionCheckResult {
  status: "pass" | "flag" | "fail";
  confidence: number; // 0-1
  raw_provider: AllowedProvider;
  reasoning?: string;
}

export async function runVisionCheck(params: {
  blurredImageUrl: string;
  targetHint: string;
  provider?: AllowedProvider;
}): Promise<VisionCheckResult> {
  const { data, error } = await supabase.functions.invoke<VisionCheckResult>("vision-check", {
    body: params,
  });

  if (error) {
    throw new Error(`[aiRouter] vision-check Edge Function call failed: ${error.message}`);
  }
  if (!data) {
    throw new Error("[aiRouter] vision-check Edge Function returned no data.");
  }
  return data;
}
