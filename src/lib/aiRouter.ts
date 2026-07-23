// C4ME's own independent AI pipeline.
// Deliberately NOT shared with Chain's live infrastructure (reuse the pattern,
// not the infra — see known-issues.md, Chain's outage history).
//
// ALLOWLIST IS INTENTIONALLY HARD-CODED. Per the Jul 9 2026 provider ToS audit:
// Groq, Gemini, Cohere, and Mistral are confirmed prohibited for this kind of
// third-party commercial use. Cerebras is ToS-clean but operationally volatile
// (its free model catalog has collapsed from ~12 models to 2 in a day before).
// Do not add a provider here without re-confirming its ToS first.

export type AllowedProvider = "openrouter" | "cloudflare_workers_ai";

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
      `[aiRouter] Provider "${provider}" is not on the allowlist. ` +
        `Only ${ALLOWED_PROVIDERS.join(", ")} are confirmed clean for commercial use.`
    );
  }
}

export async function runVisionCheck(params: {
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
  if (!match) throw new Error("[aiRouter] Vision model returned no parseable JSON.");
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

async function runOpenRouterVisionCheck(
  imageUrl: string,
  targetHint: string
): Promise<VisionCheckResult> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("[aiRouter] OPENROUTER_API_KEY is not set.");

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-flash-1.5",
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

  if (!response.ok) {
    throw new Error(`[aiRouter] OpenRouter request failed: ${response.status} ${response.statusText}`);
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
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) {
    throw new Error("[aiRouter] CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN are not set.");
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
    throw new Error(`[aiRouter] Cloudflare Workers AI request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const text: string = data?.result?.description ?? "";
  const parsed = parseModelJson(text);
  return toResult(parsed, "cloudflare_workers_ai");
}
