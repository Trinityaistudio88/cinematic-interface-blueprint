// Server-only: the one place that knows how the model provider is configured and called.
import { z } from "zod";

import { type Env, type Fetcher, get } from "./http";

export const MAX_OUTPUT_TOKENS = 4096;
const DEFAULT_MONTHLY_TOKENS = 2_000_000;

export interface AiConfig {
  url: string;
  key: string;
  model: string;
  monthlyTokens: number;
}

export function readAiConfig(env: Env): AiConfig | null {
  try {
    const base = new URL(get(env, "OMNI_AI_BASE_URL"));
    const key = get(env, "OMNI_AI_API_KEY");
    const model = get(env, "OMNI_AI_MODEL");
    const limit = get(env, "OMNI_AI_MONTHLY_TOKEN_LIMIT");
    const monthlyTokens = limit === "" ? DEFAULT_MONTHLY_TOKENS : Number(limit);
    if (base.protocol !== "https:" || base.username || base.password || base.search) return null;
    if (!key || !model || model.length > 200) return null;
    if (!Number.isInteger(monthlyTokens) || monthlyTokens < 1 || monthlyTokens > 2_000_000_000)
      return null;
    return { url: base.href.replace(/\/$/, "") + "/chat/completions", key, model, monthlyTokens };
  } catch {
    return null;
  }
}

export function callModel(ai: AiConfig, f: Fetcher, body: object, signal: AbortSignal) {
  return f(ai.url, {
    method: "POST",
    redirect: "error",
    headers: { Authorization: "Bearer " + ai.key, "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({ model: ai.model, max_tokens: MAX_OUTPUT_TOKENS, ...body }),
  });
}

export const estimateTokens = (chars: number) => Math.max(1, Math.ceil(chars / 4));

export const toolCall = z.object({
  id: z.string().min(1).max(200),
  type: z.literal("function"),
  function: z.object({ name: z.string().max(100), arguments: z.string().max(10_000) }),
});
export type ToolCall = z.infer<typeof toolCall>;
