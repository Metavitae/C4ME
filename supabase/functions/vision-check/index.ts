// C4ME's independent AI pipeline, server-side only.
// Moved here from the client (src/lib/aiRouter.ts) on 2026-07-23 per the Jul 23
// "evening 2" Direct Instructions: shipping OPENROUTER_API_KEY /
// CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN inside the Expo app bundle is
// extractable by anyone who decompiles the app — those secrets now live only
// in Supabase's own secrets manager, never in the client build.
//
// ALLOWLIST IS INTENTIONALLY HARD-CODED. Per the Jul 9 2026 provider ToS audit:
// Groq, Gemini, Cohere, and Mistral are confirmed prohibited for this kind of
// third-party commercial use. Cerebras is ToS-clean but operationally volatile
// (its free model catalog has collapsed from ~12 models to 2 in a day before).
// Do not add a provider here without re-confirming its ToS first.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

type AllowedProvider = "openrouter" | "cloudflare_workers_ai";

const ALLOWED_PROVIDERS: readonly AllowedProvider[] = [
  "openrouter",
  "cloudflare_workers_ai",
] as const;

interface VisionCheckResult {
  status: "pass" | "flag" | "fail";
  confidence: number; // 0-1
  raw_provider: AllowedProvider;
  reasoning?: string;
}

export const VISION_CONFIDENCE_THRESHOLD = 0.75;

function assertAllowedProvider(provider: string): asserts provider is AllowedProvider {
  if (!ALLOWED_PROVIDERS.includes(provider as AllowedProvider)) {
    throw new Error(
      `[vision-check] Provider "${provider}" is not on the allowlist. ` +
        `Only ${ALLOWED_PROVIDERS.join(", ")} are confirmed clean for commercial use.`
    );
  }
}

function buildVisionPrompt(targetHint: string): string {
  return (
    `You are checking a photo submitted for a scavenger-hunt style quest. ` +
    `The quest asked the player to capture: "${targetHint}". ` +
    `Does the image plausibly contain this? If the scene is crowded, busy, ` +
    `or has many similar objects making you unsure which one is meant, say so ` +
    `rather than guessing. Respond ONLY with JSON, no other text, in exactly ` +
    `this shape: {"matches": true|false, "confidence": 0.0-1.0, ` +
    `"crowded_or_ambiguous": true|false, "reasoning": "one short sentence"}`
  );
}

function parseModelJson(text: string): {
  matches: boolean;
  confidence: number;
  crowded_or_ambiguous: boolean;
  reasoning?: string;
} {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("[vision-check] Vision model returned no parseable JSON.");
  return JSON.parse(match[0]);
}

function toResult(
  parsed: ReturnType<typeof parseModelJson>,
  provider: AllowedProvider
): VisionCheckResult {
  if (parsed.crowded_or_ambiguous) {
    return {
      status: "flag",
      confidence: parsed.confidence,
      raw_provider: provider,
      reasoning: parsed.reasoning,
    };
  }
  return {
    status: parsed.matches ? "pass" : "fail",
    confidence: parsed.confidence,
    raw_provider: provider,
    reasoning: parsed.reasoning,
  };
}

// No timeout here caused the 2026-07-27 real-device bug: a hung OpenRouter
// call made the Edge Function (and the client awaiting it) spin forever
// with no error to show. 25s leaves headroom under the client's own 30s
// timeout in src/lib/aiRouter.ts, so this fires first and gives a real
// provider-attributable error instead of the client just timing out blind.
const PROVIDER_FETCH_TIMEOUT_MS = 25000;

async function runOpenRouterVisionCheck(
  imageUrl: string,
  targetHint: string
): Promise<VisionCheckResult> {
  const apiKey = Deno.env.get("OPENROUTER_API_KEY");
  if (!apiKey) throw new Error("[vision-check] OPENROUTER_API_KEY is not set.");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROVIDER_FETCH_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // Must carry the ":free" suffix — OpenRouter's non-":free" models bill
        // per token even on a free-signup account (confirmed 2026-07-23 via a
        // 402 Payment Required from google/gemini-2.5-flash, a paid model).
        // google/gemma-4-31b-it:free was upstream-rate-limited at test time;
        // this one returned a correct, real result. If this one also starts
        // failing, check openrouter.ai/models for another current ":free"
        // model with image input support before assuming the code is broken.
        model: "nvidia/nemotron-nano-12b-v2-vl:free",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: buildVisionPrompt(targetHint) },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          },
        ],
      }),
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new Error(
        `[vision-check] OpenRouter request timed out after ${PROVIDER_FETCH_TIMEOUT_MS}ms — the model call itself hung, not a code bug.`
      );
    }
    throw e;
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error(`[vision-check] OpenRouter request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const text: string = data?.choices?.[0]?.message?.content ?? "";
  const parsed = parseModelJson(text);
  return toResult(parsed, "openrouter");
}

async function runCloudflareVisionCheck(
  imageUrl: string,
  targetHint: string
): Promise<VisionCheckResult> {
  const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
  if (!accountId || !apiToken) {
    throw new Error("[vision-check] CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN are not set.");
  }

  const imageResp = await fetch(imageUrl);
  const imageBytes = new Uint8Array(await imageResp.arrayBuffer());

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/llava-hf/llava-1.5-7b-hf`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        image: Array.from(imageBytes),
        prompt: buildVisionPrompt(targetHint),
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`[vision-check] Cloudflare Workers AI request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const text: string = data?.result?.description ?? "";
  const parsed = parseModelJson(text);
  return toResult(parsed, "cloudflare_workers_ai");
}

async function runVisionCheck(params: {
  blurredImageUrl: string;
  targetHint: string;
  provider?: AllowedProvider;
}): Promise<VisionCheckResult> {
  const provider = params.provider ?? "openrouter";
  assertAllowedProvider(provider);

  if (provider === "openrouter") {
    return runOpenRouterVisionCheck(params.blurredImageUrl, params.targetHint);
  }
  return runCloudflareVisionCheck(params.blurredImageUrl, params.targetHint);
}

// Client-facing: the Expo app calls this with only the publishable/anon key,
// per the Jul 23 "evening 2" instructions — no secrets in the request.
export default {
  fetch: withSupabase({ auth: ["publishable", "secret"] }, async (req) => {
    const { blurredImageUrl, targetHint, provider } = await req.json();

    if (typeof blurredImageUrl !== "string" || typeof targetHint !== "string") {
      return Response.json(
        { error: "blurredImageUrl and targetHint are required strings." },
        { status: 400 }
      );
    }

    try {
      const result = await runVisionCheck({ blurredImageUrl, targetHint, provider });
      return Response.json(result);
    } catch (err) {
      return Response.json(
        { error: err instanceof Error ? err.message : String(err) },
        { status: 500 }
      );
    }
  }),
};

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/vision-check' \
    --header 'apiKey: <anon/publishable key>' \
    --data '{"blurredImageUrl":"https://example.com/photo.png","targetHint":"a red bicycle"}'

*/
