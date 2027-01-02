import { describe, expect, it, vi } from "vitest";
import { readEngineConfig } from "@/lib/server/engine";
import { foundationBoundary } from "@/lib/server/foundation";

// Synthetic values only. No test contacts a real engine, account or database.
const ownerId = "a1111111-1111-4111-8111-111111111111";
const conversationId = "b2222222-2222-4222-8222-222222222222";
const requestId = "c3333333-3333-4333-8333-333333333333";
const engineToken = "ab".repeat(32);
const env = {
  OMNI_OWNER_ACCESS_ENABLED: "1",
  OMNI_APP_ORIGIN: "https://omni.example.test",
  OMNI_SUPABASE_URL: "https://sample.supabase.co",
  OMNI_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic",
  OMNI_OWNER_ID: ownerId,
  OMNI_OWNER_EMAIL: "owner@example.test",
  OMNI_ENGINE_URL: "https://brain.example.test",
  OMNI_ENGINE_TOKEN: engineToken,
};
const base = "/api/omni/v1/engine";
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const session = [
  b64({ alg: "none" }),
  b64({
    sub: ownerId,
    role: "authenticated",
    aal: "aal2",
    session_id: conversationId,
    is_anonymous: false,
    iat: now - 30,
    exp: now + 3000,
  }),
  "synthetic-signature",
].join(".");
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const turn = {
  request_id: requestId,
  question: "Hello",
  answer: "Hi there",
  created_at: "2026-01-01T00:00:00.000Z",
};
const conversation = {
  id: conversationId,
  title: "Hello",
  scope: "personal",
  updated_at: "2026-01-01T00:00:00.000Z",
  turns: [turn],
};
function req(path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) {
  return new Request(env.OMNI_APP_ORIGIN + base + path, {
    method,
    headers: {
      Origin: env.OMNI_APP_ORIGIN,
      Cookie: "__Host-omni-access=" + session,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
function world(
  engine: () => Response = () => reply({ code: "ok", conversation }),
  status: () => Response = () =>
    reply({ active: true, expiresAt: new Date(Date.now() + 600_000).toISOString() }),
) {
  return vi.fn<typeof fetch>(async (input) => {
    const url = String(input);
    if (url.startsWith(env.OMNI_ENGINE_URL)) return engine();
    if (url.endsWith("/auth/v1/user"))
      return reply({
        id: ownerId,
        email: "owner@example.test",
        email_confirmed_at: "2026-01-01T00:00:00Z",
        role: "authenticated",
      });
    return status();
  });
}
const engineCalls = (f: ReturnType<typeof world>) =>
  f.mock.calls.filter(([url]) => String(url).startsWith(env.OMNI_ENGINE_URL));
const message = { conversationId, requestId, prompt: "Hello" };

describe("private engine configuration", () => {
  it("accepts only a plain HTTPS address and a full-strength token", () => {
    expect(readEngineConfig(env)).toEqual({
      url: "https://brain.example.test",
      token: engineToken,
    });
    for (const over of [
      { OMNI_ENGINE_URL: "" },
      { OMNI_ENGINE_URL: "http://brain.example.test" },
      { OMNI_ENGINE_URL: "https://u:p@brain.example.test" },
      { OMNI_ENGINE_URL: "https://brain.example.test/v1" },
      { OMNI_ENGINE_URL: env.OMNI_APP_ORIGIN },
      { OMNI_ENGINE_TOKEN: "" },
      { OMNI_ENGINE_TOKEN: "short" },
    ])
      expect(readEngineConfig({ ...env, ...over })).toBeNull();
  });
  it("says it is not configured instead of guessing an address", async () => {
    const f = world();
    const res = await foundationBoundary(req("/status"), { ...env, OMNI_ENGINE_URL: "" }, f);
    expect(res?.status).toBe(503);
    expect(await res?.json()).toEqual({ error: "engine-not-configured" });
    expect(engineCalls(f)).toHaveLength(0);
  });
});

describe("private engine boundary", () => {
  it("asks the database about the owner session before the engine hears anything", async () => {
    const f = world(undefined, () => reply({}, 403));
    expect((await foundationBoundary(req("/conversations", "POST", message), env, f))?.status).toBe(
      401,
    );
    expect(
      (await foundationBoundary(req("/status", "GET", undefined, { Cookie: "" }), env, f))?.status,
    ).toBe(401);
    expect(
      (
        await foundationBoundary(
          req("/conversations", "POST", message, { Origin: "https://evil.test" }),
          env,
          f,
        )
      )?.status,
    ).toBe(403);
    expect(engineCalls(f)).toHaveLength(0);
  });
  it("sends a message with the server's token only and returns the saved conversation", async () => {
    const f = world();
    const res = await foundationBoundary(req("/conversations", "POST", message), env, f);
    const text = await res!.text();
    expect(res?.status).toBe(200);
    expect(JSON.parse(text)).toEqual({
      id: conversationId,
      title: "Hello",
      updatedAt: conversation.updated_at,
      turns: [{ requestId, question: "Hello", answer: "Hi there", at: turn.created_at }],
    });
    expect(text).not.toContain(engineToken);
    const [url, init] = engineCalls(f)[0]!;
    expect(url).toBe("https://brain.example.test/v1/conversations/send");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer " + engineToken);
    expect(JSON.stringify(init)).not.toContain(session);
    expect(init?.redirect).toBe("error");
    expect(JSON.parse(String(init?.body))).toEqual({ ...message, scope: "personal" });
  });
  it("lists, opens and deletes conversations", async () => {
    const list = world(() =>
      reply({
        code: "ok",
        conversations: [
          { ...conversation, turns: [{ ...turn, answer: null }] },
          { ...conversation, turns: null },
        ],
      }),
    );
    expect(await (await foundationBoundary(req("/conversations"), env, list))?.json()).toEqual(
      [0, 1].map(() => ({
        id: conversationId,
        title: "Hello",
        updatedAt: conversation.updated_at,
      })),
    );
    const open = world();
    expect(
      (await foundationBoundary(req("/conversations?id=" + conversationId), env, open))?.status,
    ).toBe(200);
    expect(engineCalls(open)[0]![0]).toBe(
      `https://brain.example.test/v1/conversations?id=${conversationId}&scope=personal`,
    );
    const gone = world(() => reply({ code: "deleted" }));
    expect(
      await (
        await foundationBoundary(req("/conversations", "DELETE", { id: conversationId }), env, gone)
      )?.json(),
    ).toEqual({ deleted: true });
    expect(JSON.parse(String(engineCalls(gone)[0]![1]?.body))).toEqual({
      id: conversationId,
      scope: "personal",
    });
  });
  it("reports whether the engine answers and has a model", async () => {
    const f = world(() =>
      reply({ code: "ok", configured: true, model: "m1", models: ["m1"], credits: { secret: 1 } }),
    );
    expect(await (await foundationBoundary(req("/status"), env, f))?.json()).toEqual({
      modelReady: true,
      model: "m1",
    });
  });
  it("refuses malformed input before the engine is called", async () => {
    const f = world();
    for (const body of [
      { ...message, conversationId: "compare" },
      { ...message, prompt: " " },
      { ...message, prompt: "x".repeat(6001) },
      { ...message, scope: "business" },
    ])
      expect((await foundationBoundary(req("/conversations", "POST", body), env, f))?.status).toBe(
        400,
      );
    expect((await foundationBoundary(req("/conversations?id=x"), env, f))?.status).toBe(400);
    expect((await foundationBoundary(req("/v1/guardian"), env, f))?.status).toBe(404);
    expect(engineCalls(f)).toHaveLength(0);
  });
  it("names each engine refusal without ending the owner's session or passing details on", async () => {
    for (const [code, status, error, out] of [
      ["authentication_required", 401, "engine-refused", 502],
      ["owner_link_denied", 403, "engine-refused", 502],
      ["not_authorized", 403, "engine-paused", 503],
      ["model_not_authorized", 403, "model-not-configured", 503],
      ["budget_exceeded", 429, "budget", 429],
      ["conversation_busy", 409, "busy", 409],
      ["conversation_turn_limit", 409, "conversation-full", 409],
      ["not_found", 404, "not-found", 404],
      ["reconciliation_required", 503, "answer-unconfirmed", 502],
      ["surprise", 500, "engine-unavailable", 502],
    ] as const) {
      const res = await foundationBoundary(
        req("/conversations", "POST", message),
        env,
        world(() => reply({ code, detail: "private" }, status)),
      );
      expect([code, res?.status, await res?.json()]).toEqual([code, out, { error }]);
      expect(res?.headers.get("Set-Cookie")).toBeNull();
    }
  });
  it("never invents an answer from a broken, oversized or missing reply", async () => {
    for (const engine of [
      () => new Response("<html>"),
      () => reply({ code: "ok" }),
      () => new Response("x".repeat(5_000_001)),
      () => {
        throw new Error("network");
      },
    ]) {
      const res = await foundationBoundary(
        req("/conversations", "POST", message),
        env,
        world(engine),
      );
      expect(res?.status).toBe(502);
      expect(await res?.json()).toEqual({ error: "answer-unconfirmed" });
    }
    const list = await foundationBoundary(
      req("/conversations"),
      env,
      world(() => new Response("<html>")),
    );
    expect(await list?.json()).toEqual({ error: "engine-unavailable" });
  });
});
