import { describe, it, expect, vi } from "vitest";
import { foundationBoundary, readFoundationConfig } from "@/lib/server/foundation";

const ownerId = "a1111111-1111-4111-8111-111111111111";
const project = "b2222222-2222-4222-8222-222222222222";
const record = "c3333333-3333-4333-8333-333333333333";
const other = "d4444444-4444-4444-8444-444444444444";
const env = {
  OMNI_OWNER_ACCESS_ENABLED: "1",
  OMNI_APP_ORIGIN: "https://omni.example.test",
  OMNI_SUPABASE_URL: "https://sample.supabase.co",
  OMNI_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic",
  OMNI_OWNER_ID: ownerId,
  OMNI_OWNER_EMAIL: "owner@example.test",
};
// Synthetic, unsigned token carrying the claims an assured owner session needs (aal2, session, <1h).
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
const token = [
  b64({ alg: "none" }),
  b64({
    sub: ownerId,
    role: "authenticated",
    aal: "aal2",
    session_id: "e5555555-5555-4555-8555-555555555555",
    is_anonymous: false,
    iat: Math.floor(Date.now() / 1000) - 30,
    exp: Math.floor(Date.now() / 1000) + 3000,
  }),
  "synthetic-signature",
].join(".");
const sessionOk = () => ({ active: true, expiresAt: new Date(Date.now() + 600000).toISOString() });
const user = {
  id: ownerId,
  email: "owner@example.test",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  role: "authenticated",
};
const base = "/api/omni/v1";
const row = {
  id: record,
  scope: "project",
  projectId: project,
  title: "QA memory",
  content: "synthetic",
  source: "QA",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  revision: 1,
};
const data = {
  scope: "project",
  projectId: project,
  title: "QA memory",
  content: "synthetic",
  source: "QA",
};
function req(
  path: string,
  method = "GET",
  body?: unknown,
  hasCookie = true,
  origin = env.OMNI_APP_ORIGIN,
) {
  return new Request(env.OMNI_APP_ORIGIN + path, {
    method,
    headers: {
      Origin: origin,
      ...(hasCookie ? { Cookie: "__Host-omni-access=" + token } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
function fake(result: unknown, status = 200, identity = user) {
  return vi.fn<typeof fetch>(async (input, init) =>
    String(input).endsWith("/auth/v1/user")
      ? reply(identity)
      : String(init?.body ?? "").includes('"session_status"')
        ? reply(sessionOk())
        : String(init?.body ?? "").includes('"revoke_sessions"')
          ? reply({ revoked: true })
          : reply(result, status),
  );
}
describe("G1 owner boundary", () => {
  it("fails closed when secrets are absent; preview is explicit and loopback only", async () => {
    expect((await foundationBoundary(req("/"), {}))?.status).toBe(503);
    expect(
      (await foundationBoundary(req(base + "/auth/session"), { OMNI_PREVIEW_MODE: "1" }))?.status,
    ).toBe(503);
    expect(
      await (
        await foundationBoundary(new Request("http://127.0.0.1:4192" + base + "/auth/session"), {
          OMNI_PREVIEW_MODE: "1",
        })
      )?.json(),
    ).toEqual({ mode: "preview" });
    expect(
      (
        await foundationBoundary(new Request("http://127.0.0.1:4192" + base + "/memory"), {
          OMNI_PREVIEW_MODE: "1",
        })
      )?.status,
    ).toBe(503);
  });
  it("keeps the configured Lovable commissioning preview demo-only without calling upstream", async () => {
    const preview = "https://id-preview--7ef52f1c-4955-4241-9afc-0ccc94ce85cf.lovable.app";
    const staging = { ...env, OMNI_APP_ORIGIN: preview, OMNI_OWNER_ACCESS_ENABLED: "0" };
    const f = fake(row);
    expect(await foundationBoundary(new Request(preview + "/"), staging, f)).toBeNull();
    expect(
      await (
        await foundationBoundary(new Request(preview + base + "/auth/session"), staging, f)
      )?.json(),
    ).toEqual({ mode: "preview" });
    for (const [path, method] of [
      [base + "/projects", "GET"],
      [base + "/memory", "POST"],
      [base + "/auth/login", "POST"],
    ] as const) {
      expect(
        (await foundationBoundary(new Request(preview + path, { method }), staging, f))?.status,
      ).toBe(503);
    }
    expect(
      (await foundationBoundary(new Request("https://another.lovable.app/"), staging, f))?.status,
    ).toBe(503);
    expect(
      (
        await foundationBoundary(
          new Request(preview + "/"),
          { ...staging, OMNI_OWNER_ACCESS_ENABLED: "1", OMNI_OWNER_ID: "" },
          f,
        )
      )?.status,
    ).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });
  it("does not enable owner access merely because credentials exist", async () => {
    const f = fake([]);
    expect(
      (
        await foundationBoundary(
          req(base + "/projects"),
          { ...env, OMNI_OWNER_ACCESS_ENABLED: "0" },
          f,
        )
      )?.status,
    ).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });
  it("allows a custom HTTPS backend only when it exactly matches trusted managed configuration", () => {
    const custom = "https://managed.example.test";
    expect(readFoundationConfig({ ...env, OMNI_SUPABASE_URL: custom })).toBeNull();
    expect(
      readFoundationConfig({ ...env, OMNI_SUPABASE_URL: custom, SUPABASE_URL: custom })?.supabase,
    ).toBe(custom);
    expect(
      readFoundationConfig({
        ...env,
        OMNI_SUPABASE_URL: custom,
        SUPABASE_URL: "https://different.example.test",
      }),
    ).toBeNull();
    expect(
      readFoundationConfig({
        ...env,
        OMNI_SUPABASE_URL: "https://127.0.0.1",
        SUPABASE_URL: "https://127.0.0.1",
      }),
    ).toBeNull();
    expect(
      readFoundationConfig({
        ...env,
        OMNI_SUPABASE_URL: "https://managed.example.test:8443",
        SUPABASE_URL: "https://managed.example.test:8443",
      }),
    ).toBeNull();
  });
  it("refuses non-HTTPS, user-controlled upstreams and service role keys", () => {
    expect(readFoundationConfig(env)).not.toBeNull();
    for (const overrides of [
      { OMNI_SUPABASE_URL: "http://sample.supabase.co" },
      { OMNI_SUPABASE_URL: "https://evil.test" },
      { OMNI_SUPABASE_URL: "https://sample.supabase.co/rest/v1" },
      { OMNI_SUPABASE_PUBLISHABLE_KEY: "sb_secret_test" },
      { OMNI_APP_ORIGIN: "https://omni.example.test/path" },
    ])
      expect(readFoundationConfig({ ...env, ...overrides })).toBeNull();
  });
  it("denies direct anonymous APIs and redirects anonymous app pages without upstream calls", async () => {
    const f = fake([]);
    expect(
      (await foundationBoundary(req(base + "/projects", "GET", undefined, false), env, f))?.status,
    ).toBe(401);
    const res = await foundationBoundary(
      req("/intelligence/memory", "GET", undefined, false),
      env,
      f,
    );
    expect(res?.status).toBe(303);
    expect(res?.headers.get("Location")).toBe(base + "/auth/login");
    expect(f).not.toHaveBeenCalled();
  });
  it("rejects another authenticated UUID, unconfirmed user and wrong email", async () => {
    for (const identity of [
      { ...user, id: other },
      { ...user, email_confirmed_at: "" },
      { ...user, email: "other@example.test" },
    ]) {
      const f = fake([], 200, identity);
      expect((await foundationBoundary(req(base + "/projects"), env, f))?.status).toBe(401);
      expect(f).toHaveBeenCalledTimes(1);
    }
  });
  it("denies cross-origin mutations before authentication or database calls", async () => {
    const f = fake(row);
    expect(
      (
        await foundationBoundary(
          req(base + "/memory", "POST", data, true, "https://evil.test"),
          env,
          f,
        )
      )?.status,
    ).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });
  it("logs in only the pre-provisioned owner and never returns provider tokens or refresh tokens", async () => {
    const factor = "f6666666-6666-4666-8666-666666666666";
    const f = vi.fn<typeof fetch>(async (input, init) =>
      String(input).endsWith("/challenge")
        ? reply({ id: "a7777777-7777-4777-8777-777777777777" })
        : String(init?.body ?? "").includes('"session_status"')
          ? reply(sessionOk())
          : reply({
              access_token: token,
              refresh_token: "synthetic-refresh",
              expires_in: 3600,
              user: { ...user, factors: [{ id: factor, factor_type: "totp", status: "verified" }] },
            }),
    );
    const login = new Request(env.OMNI_APP_ORIGIN + base + "/auth/login", {
      method: "POST",
      headers: { Origin: env.OMNI_APP_ORIGIN, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        email: user.email,
        password: "synthetic-password",
        code: "123456",
      }),
    });
    const res = await foundationBoundary(login, env, f);
    expect(res?.status).toBe(303);
    expect(res?.headers.get("Set-Cookie")).toMatch(
      /Secure; HttpOnly; SameSite=Strict; Max-Age=(29\d\d|3000)$/,
    );
    expect(res?.headers.get("Set-Cookie")).not.toContain("synthetic-refresh");
    expect(await res?.text()).toBe("");
  });
  it("rejects credentials if the provider returns a different user", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      reply({ access_token: token, expires_in: 3600, user: { ...user, id: other } }),
    );
    const login = new Request(env.OMNI_APP_ORIGIN + base + "/auth/login", {
      method: "POST",
      headers: { Origin: env.OMNI_APP_ORIGIN, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ email: user.email, password: "test", code: "123456" }),
    });
    const res = await foundationBoundary(login, env, f);
    expect(res?.status).toBe(401);
    expect(res?.headers.get("Set-Cookie")).toBeNull();
  });
  it("rejects injected ownership, project mismatch and malformed scoped inputs", async () => {
    for (const payload of [
      { ...data, ownerId: other },
      { ...data, projectId: null },
      { ...data, visibility: "agents" },
      { ...data, content: "x".repeat(100001) },
    ]) {
      const f = fake(row);
      expect(
        (await foundationBoundary(req(base + "/memory", "POST", payload), env, f))?.status,
      ).toBe(400);
      expect(f).toHaveBeenCalledTimes(1);
    }
  });
  it("uses the verified user JWT, never a service role, and forwards only validated payload", async () => {
    const f = fake(row);
    const res = await foundationBoundary(req(base + "/memory", "POST", data), env, f);
    expect(res?.status).toBe(200);
    expect(await res?.json()).toEqual(row);
    const [url, init] = f.mock.calls[1]!;
    expect(url).toBe(env.OMNI_SUPABASE_URL + "/rest/v1/rpc/omni_g1");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer " + token);
    expect(JSON.parse(String(init?.body))).toEqual({ operation: "create_memory", payload: data });
  });
  it("never returns cross-project data even if storage returns the wrong scope", async () => {
    const f = fake([row]);
    expect(
      (await foundationBoundary(req(base + "/memory?projectId=" + other), env, f))?.status,
    ).toBe(502);
    expect((await foundationBoundary(req(base + "/memory"), env, f))?.status).toBe(502);
  });
  it("requires revisions, preserves storage conflicts, and rejects optimistic output mismatch", async () => {
    const f = fake(row);
    expect(
      (await foundationBoundary(req(base + "/memory", "PATCH", { id: record, data }), env, f))
        ?.status,
    ).toBe(400);
    const update = { id: record, revision: 1, data };
    expect(
      (await foundationBoundary(req(base + "/memory", "PATCH", update), env, fake({}, 409)))
        ?.status,
    ).toBe(409);
    expect(
      (await foundationBoundary(req(base + "/memory", "PATCH", update), env, fake(row)))?.status,
    ).toBe(502);
    expect(
      (
        await foundationBoundary(
          req(base + "/memory", "PATCH", update),
          env,
          fake({ ...row, revision: 2 }),
        )
      )?.status,
    ).toBe(200);
  });
  it("never fabricates success on storage failure or unexpected response", async () => {
    expect((await foundationBoundary(req(base + "/projects"), env, fake({}, 500)))?.status).toBe(
      503,
    );
    expect(
      (await foundationBoundary(req(base + "/projects"), env, fake({ unexpected: true })))?.status,
    ).toBe(502);
  });
  it("clears owner cookie, records the revocation and uses a provider logout, never exposes credentials", async () => {
    const f = fake({});
    const res = await foundationBoundary(req(base + "/auth/logout", "POST"), env, f);
    expect(res?.status).toBe(303);
    expect(res?.headers.get("Set-Cookie")).toContain("Max-Age=0");
    expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).toEqual({
      operation: "revoke_sessions",
      payload: {},
    });
    expect(f.mock.calls[3]?.[0]).toBe(env.OMNI_SUPABASE_URL + "/auth/v1/logout?scope=global");
  });
});
