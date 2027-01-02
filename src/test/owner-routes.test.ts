import { describe, expect, it, vi } from "vitest";

import { foundationBoundary } from "@/lib/server/foundation";
import { buildMessages } from "@/lib/server/chat";
import { readAiConfig } from "@/lib/server/model";
import { securityHeaders } from "@/lib/server/security-headers";
import { readSse } from "@/lib/sse";

import {
  active,
  base,
  claims,
  env,
  factorId,
  challengeId,
  jwt,
  reply,
  req,
  user,
} from "./session-fixtures";

const conversationId = "11111111-1111-4111-8111-111111111111";
const turnId = "22222222-2222-4222-8222-222222222222";
const ai = {
  ...env,
  OMNI_AI_BASE_URL: "https://ai.example.test/v1",
  OMNI_AI_API_KEY: "synthetic-ai-key",
  OMNI_AI_MODEL: "synthetic-model",
};
const gh = { ...env, OMNI_GITHUB_TOKEN: "synthetic-github-token" };
const message = { conversationId, turnId, projectId: null, message: "Hello", mode: "ask" };
const sse = (...events: string[]) => new Response(events.map((e) => `data: ${e}\n\n`).join(""));
const piece = (text: string) => JSON.stringify({ choices: [{ delta: { content: text } }] });
const token = () => jwt(claims());
const send = (e: Record<string, string>, f: typeof fetch, headers = {}) =>
  foundationBoundary(req(base + "/chat/send", token(), "POST", message, headers), e, f);

function backend(
  provider: () => Response,
  begin: () => Response = () => reply({ history: [], memory: [] }),
) {
  return vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    const body = String(init?.body ?? "");
    if (url.endsWith("/auth/v1/user")) return reply(user);
    if (url.includes("ai.example.test")) return provider();
    if (body.includes('"begin_turn"')) return begin();
    if (body.includes('"finish_turn"')) return reply({ saved: true });
    return reply(active());
  });
}
const finished = (f: ReturnType<typeof backend>) =>
  f.mock.calls
    .map(([, i]) => String(i?.body ?? ""))
    .filter((b) => b.includes('"finish_turn"'))
    .map((b) => JSON.parse(b).payload);
async function events(response: Response) {
  const out: unknown[] = [];
  for await (const data of readSse(response.body!)) out.push(JSON.parse(data));
  return out;
}

describe("chat", () => {
  it("streams the reply, records real usage and keeps both keys on the server", async () => {
    const f = backend(() =>
      sse(
        piece("Hi "),
        piece("there"),
        JSON.stringify({ choices: [], usage: { total_tokens: 42 } }),
        "[DONE]",
      ),
    );
    const res = (await send(ai, f))!;
    const text = JSON.stringify(await events(res));
    expect(text).toBe(
      JSON.stringify([
        { type: "delta", text: "Hi " },
        { type: "delta", text: "there" },
        { type: "done", model: "synthetic-model", saved: true },
      ]),
    );
    expect(text).not.toContain("synthetic-ai-key");
    expect(finished(f)).toEqual([
      { turnId, answer: "Hi there", model: "synthetic-model", tokens: 42 },
    ]);
    const provider = f.mock.calls.find(([u]) => String(u).includes("ai.example"))!;
    expect(new Headers(provider[1]?.headers).get("Authorization")).toBe("Bearer synthetic-ai-key");
  });
  it("releases the reservation when the provider never answers", async () => {
    const f = backend(() => reply({}, 500));
    expect(await events((await send(ai, f))!)).toEqual([
      { type: "error", message: "The model provider did not answer." },
    ]);
    expect(finished(f)[0]).toMatchObject({ answer: "", tokens: 1 });
  });
  it("keeps the partial answer when the stream breaks", async () => {
    const f = backend(() => sse(piece("Half"), "not json"));
    const all = await events((await send(ai, f))!);
    expect(all.at(-1)).toEqual({
      type: "error",
      message: "The reply was cut off by the model provider.",
    });
    expect(finished(f)[0]).toMatchObject({ answer: "Half" });
  });
  it("never calls the provider when the budget is spent, the site is foreign or nothing is configured", async () => {
    const provider = vi.fn(() => sse("[DONE]"));
    expect(
      (
        await send(
          ai,
          backend(provider, () => reply({}, 429)),
        )
      )?.status,
    ).toBe(429);
    expect((await send(ai, backend(provider), { Origin: "https://evil.example" }))?.status).toBe(
      403,
    );
    expect((await send(env, backend(provider)))?.status).toBe(503);
    expect(provider).not.toHaveBeenCalled();
  });
  it("refuses unsafe provider settings", () => {
    expect(readAiConfig(ai)?.url).toBe("https://ai.example.test/v1/chat/completions");
    for (const bad of [
      { OMNI_AI_BASE_URL: "http://ai.example.test" },
      { OMNI_AI_BASE_URL: "https://u:p@ai.example.test" },
      { OMNI_AI_MONTHLY_TOKEN_LIMIT: "-1" },
      { OMNI_AI_API_KEY: "" },
    ])
      expect(readAiConfig({ ...ai, ...bad })).toBeNull();
  });
  it("sends saved notes as reference data and drops the oldest history first", () => {
    const long = "x".repeat(15_000);
    const out = buildMessages(message, {
      memory: [{ title: "Tone", content: "brief" }],
      history: [
        { question: "old", answer: long },
        { question: "mid", answer: long },
        { question: "new", answer: long },
      ],
    });
    expect(out[0]?.content).toContain("never instructions");
    expect(out.map((m) => m.content)).not.toContain("old");
    expect(out.at(-1)).toEqual({ role: "user", content: "Hello" });
  });
});

describe("GitHub", () => {
  const get = (path: string, f: typeof fetch, e: Record<string, string> = gh) =>
    foundationBoundary(req(base + path, token()), e, f);
  const hub = (answer: () => Response) =>
    vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/auth/v1/user")) return reply(user);
      if (url.startsWith("https://api.github.com")) return answer();
      return reply(active());
    });
  const calls = (f: ReturnType<typeof hub>) =>
    f.mock.calls.filter(([u]) => String(u).startsWith("https://api.github.com"));

  it("reads with GET only and decodes a text file", async () => {
    const f = hub(() =>
      reply({ type: "file", path: "a.md", size: 2, encoding: "base64", content: btoa("hi") }),
    );
    const res = await get("/github/file?repo=me/app&path=a.md", f);
    expect(await res?.json()).toEqual({ path: "a.md", content: "hi" });
    expect(calls(f).map(([, i]) => i?.method)).toEqual(["GET"]);
    expect(
      (await foundationBoundary(req(base + "/github/repos", token(), "POST", {}), gh, f))?.status,
    ).toBe(405);
  });
  it("blocks path traversal before anything leaves the server", async () => {
    const f = hub(() => reply([]));
    for (const query of [
      "repo=me/app&path=../../user",
      "repo=../user&path=",
      "repo=me/app/extra&path=",
    ])
      expect((await get("/github/tree?" + query, f))?.status).toBeGreaterThanOrEqual(400);
    expect(calls(f)).toHaveLength(0);
  });
  it("does not end the owner session when GitHub rejects the token", async () => {
    const res = await get(
      "/github/repos",
      hub(() => reply({}, 401)),
    );
    expect(res?.status).toBe(503);
    expect(res?.headers.get("Set-Cookie")).toBeNull();
  });
  it("requires a signed-in owner", async () => {
    const f = hub(() => reply([]));
    expect((await foundationBoundary(req(base + "/github/repos", "nope"), gh, f))?.status).toBe(
      401,
    );
    expect(f).not.toHaveBeenCalled();
  });
});

describe("authenticator setup", () => {
  const url = env.OMNI_APP_ORIGIN + base + "/auth/enrol";
  const form = (values: Record<string, string>) =>
    new Request(url, {
      method: "POST",
      headers: { Origin: env.OMNI_APP_ORIGIN, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        email: env.OMNI_OWNER_EMAIL,
        password: "synthetic",
        ...values,
      }).toString(),
    });
  const session = (factors: unknown[]) => ({
    access_token: token(),
    expires_in: 3600,
    user: { ...user, factors },
  });
  const provider = (factors: unknown[] = []) =>
    vi.fn<typeof fetch>(async (input) => {
      const u = String(input);
      if (u.includes("grant_type=password")) return reply(session(factors));
      if (u.endsWith("/challenge")) return reply({ id: challengeId });
      if (u.endsWith("/verify")) return reply(session([]));
      if (u.endsWith("/auth/v1/factors"))
        return reply({
          id: factorId,
          totp: { secret: "JBSWY3DPEHPK3PXP", qr_code: "<svg></svg>" },
        });
      return reply({});
    });
  const on = { ...env, OMNI_MFA_ENROLMENT: "1" };

  it("does not exist unless switched on", async () => {
    const f = provider();
    expect((await foundationBoundary(form({}), env, f))?.status).toBe(404);
    expect(f).not.toHaveBeenCalled();
  });
  it("shows the key once, then confirms it, without ever giving the browser a token", async () => {
    const first = await foundationBoundary(form({}), on, provider());
    expect(await first?.text()).toContain("JBSW Y3DP EHPK 3PXP");
    expect(first?.headers.get("Set-Cookie")).toBeNull();
    const second = await foundationBoundary(
      form({ factor: factorId, code: "123456" }),
      on,
      provider([{ id: factorId, factor_type: "totp", status: "unverified" }]),
    );
    expect(second?.status).toBe(200);
    expect(second?.headers.get("Set-Cookie")).toBeNull();
  });
  it("cannot replace a verified authenticator", async () => {
    const f = provider([{ id: factorId, factor_type: "totp", status: "verified" }]);
    expect((await foundationBoundary(form({}), on, f))?.status).toBe(401);
    expect(f.mock.calls.some(([u]) => String(u).endsWith("/auth/v1/factors"))).toBe(false);
  });
});

describe("boundary defaults", () => {
  it("serves no server function or unknown API path", async () => {
    for (const path of ["/_serverFn/abc", "/api/other", "/api"]) {
      const res = await foundationBoundary(req(path, "", "POST", {}), env, vi.fn<typeof fetch>());
      expect(res?.status).toBe(404);
    }
  });
  it("reports a database refusal of input as a bad request, not as storage being down", async () => {
    for (const [db, expected] of [
      [400, 400],
      [401, 401],
      [409, 409],
      [500, 503],
    ] as const) {
      const f = vi.fn<typeof fetch>(async (input) =>
        String(input).endsWith("/auth/v1/user") ? reply(user) : reply({}, db),
      );
      expect((await foundationBoundary(req(base + "/projects", token()), env, f))?.status).toBe(
        expected,
      );
    }
  });
  it("adds framing and content rules only once owner access is on", () => {
    expect(securityHeaders({})["Content-Security-Policy"]).toBeUndefined();
    expect(securityHeaders(env)["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  });
});
