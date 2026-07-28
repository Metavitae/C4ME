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

// Real device test (2026-07-27) found the submit flow spinning forever on
// an infinite loader: every other step in the chain (auth, quest fetch,
// storage upload, signed URL) resolved in under 1.2s when traced directly
// against the live project, but this call never resolved at all. Neither
// this client call nor the Edge Function's own OpenRouter fetch had a
// timeout, so a slow/stuck upstream model had no way to surface as an
// error — the UI just spun. This timeout turns that into a real error.
const VISION_CHECK_TIMEOUT_MS = 30000;

export async function runVisionCheck(params: {
  blurredImageUrl: string;
  targetHint: string;
  provider?: AllowedProvider;
}): Promise<VisionCheckResult> {
  const invokePromise = supabase.functions.invoke<VisionCheckResult>("vision-check", {
    body: params,
  });
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(
      () =>
        reject(
          new Error(
            `[aiRouter] vision-check Edge Function call timed out after ${VISION_CHECK_TIMEOUT_MS}ms — likely a stuck upstream model call or a dead function deployment, not a client bug.`
          )
        ),
      VISION_CHECK_TIMEOUT_MS
    )
  );

  const { data, error } = await Promise.race([invokePromise, timeoutPromise]);

  if (error) {
    throw new Error(`[aiRouter] vision-check Edge Function call failed: ${error.message}`);
  }
  if (!data) {
    throw new Error("[aiRouter] vision-check Edge Function returned no data.");
  }
  return data;
}
