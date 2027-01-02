// Server-only entry. Never import this module from a browser component.
import { z } from "zod";
import {
  chatConversation,
  chatDelete,
  chatInput,
  chatSummary,
  engineStatus,
} from "../contracts/engine";
import { uuid } from "../contracts/foundation";

/** The owner's private engine. Its address and token live in server secrets and nowhere else. */
type Env = Record<string, unknown>;
export interface EngineConfig {
  url: string;
  token: string;
}
export function readEngineConfig(env: Env): EngineConfig | null {
  try {
    const raw = env["OMNI_ENGINE_URL"],
      token = env["OMNI_ENGINE_TOKEN"];
    if (typeof raw !== "string" || typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
      return null;
    const url = new URL(raw);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.origin !== url.href.replace(/\/$/, "") ||
      url.origin === env["OMNI_APP_ORIGIN"]
    )
      return null;
    return { url: url.origin, token };
  } catch {
    return null;
  }
}

const REPLY_LIMIT = 5_000_000;
// The engine gives one model 45 seconds and may try another, so a message waits longer than a read.
const SEND_MS = 100_000,
  READ_MS = 12_000;
/** Engine refusals by name. Never 401: an engine problem must not look like the owner being signed out. */
const REFUSALS: Record<string, [number, string]> = {
  authentication_required: [502, "engine-refused"],
  origin_denied: [502, "engine-refused"],
  owner_link_denied: [502, "engine-refused"],
  owner_link_no_account: [502, "engine-refused"],
  not_authorized: [503, "engine-paused"],
  model_not_authorized: [503, "model-not-configured"],
  inference_not_configured: [503, "model-not-configured"],
  budget_exceeded: [429, "budget"],
  out_of_tokens: [429, "budget"],
  conversation_busy: [409, "busy"],
  duplicate_request: [409, "busy"],
  conversation_turn_limit: [409, "conversation-full"],
  conversation_limit: [409, "too-many-conversations"],
  not_found: [404, "not-found"],
  // The model may have run, so nothing here or in the browser sends the message again by itself.
  reconciliation_required: [502, "answer-unconfirmed"],
  inference_failed: [502, "answer-unconfirmed"],
  unavailable: [502, "answer-unconfirmed"],
};
class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

const rawSummary = z.object({ id: uuid, title: z.string(), updated_at: z.string() });
const rawTurn = z.object({
  request_id: uuid,
  question: z.string(),
  answer: z.string().nullable(),
  created_at: z.string(),
});
const conversationReply = z
  .object({ conversation: rawSummary.extend({ turns: z.array(rawTurn) }) })
  .transform(({ conversation: c }) => ({
    id: c.id,
    title: c.title,
    updatedAt: c.updated_at,
    turns: c.turns.map((t) => ({
      requestId: t.request_id,
      question: t.question,
      answer: t.answer,
      at: t.created_at,
    })),
  }))
  .pipe(chatConversation);
const listReply = z
  .object({ conversations: z.array(rawSummary).max(100) })
  .transform((r) =>
    r.conversations.map((c) => ({ id: c.id, title: c.title, updatedAt: c.updated_at })),
  )
  .pipe(z.array(chatSummary));
const statusReply = z
  .object({ configured: z.boolean(), model: z.string().nullable() })
  .transform((r) => ({ modelReady: r.configured, model: r.model }))
  .pipe(engineStatus);
const deletedReply = z
  .object({ code: z.literal("deleted") })
  .transform(() => ({ deleted: true as const }));

async function text(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let out = "",
    size = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) return out + decoder.decode();
    size += part.value.byteLength;
    if (size > REPLY_LIMIT) {
      await reader.cancel();
      throw new Error("size");
    }
    out += decoder.decode(part.value, { stream: true });
  }
}
async function ask<T>(
  config: EngineConfig,
  f: typeof fetch,
  method: string,
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
): Promise<T> {
  const sending = method === "POST";
  const unknown = new Refusal(502, sending ? "answer-unconfirmed" : "engine-unavailable");
  let status: number, value: unknown;
  try {
    const response = await f(config.url + path, {
      method,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(sending ? SEND_MS : READ_MS),
      headers: {
        Authorization: "Bearer " + config.token,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    status = response.status;
    value = JSON.parse(await text(response));
  } catch {
    throw unknown;
  }
  if (status < 200 || status > 299) {
    const code = z.object({ code: z.string() }).safeParse(value);
    const known =
      code.success && Object.hasOwn(REFUSALS, code.data.code)
        ? REFUSALS[code.data.code]
        : undefined;
    throw new Refusal(...(known ?? ([502, "engine-unavailable"] as [number, string])));
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw unknown;
  return parsed.data;
}

/** Runs only after the caller has confirmed the owner session. Input errors are thrown to the caller. */
export async function engineOperation(
  request: Request,
  env: Env,
  resource: string,
  payload: () => Promise<unknown>,
  f: typeof fetch,
): Promise<{ status: number; value: unknown }> {
  const config = readEngineConfig(env);
  if (!config) return { status: 503, value: { error: "engine-not-configured" } };
  const ok = (value: unknown) => ({ status: 200, value });
  try {
    const operation = request.method + " " + resource;
    if (operation === "GET /status")
      return ok(await ask(config, f, "GET", "/v1/intelligence", statusReply));
    if (operation === "GET /conversations") {
      const id = new URL(request.url).searchParams.get("id");
      return ok(
        id === null
          ? await ask(config, f, "GET", "/v1/conversations?scope=personal", listReply)
          : await ask(
              config,
              f,
              "GET",
              `/v1/conversations?id=${uuid.parse(id)}&scope=personal`,
              conversationReply,
            ),
      );
    }
    if (operation === "POST /conversations")
      return ok(
        await ask(config, f, "POST", "/v1/conversations/send", conversationReply, {
          ...chatInput.parse(await payload()),
          scope: "personal",
        }),
      );
    if (operation === "DELETE /conversations")
      return ok(
        await ask(config, f, "DELETE", "/v1/conversations", deletedReply, {
          ...chatDelete.parse(await payload()),
          scope: "personal",
        }),
      );
    return { status: 404, value: { error: "not-found" } };
  } catch (error) {
    if (error instanceof Refusal) return { status: error.status, value: { error: error.code } };
    throw error;
  }
}
