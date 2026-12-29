import { describe, it, expect, vi } from "vitest";
import { assuredSeconds, foundationBoundary, readFoundationConfig } from "@/lib/server/foundation";

// Synthetic values only. No test contacts a real account, provider or database.
const ownerId = "a1111111-1111-4111-8111-111111111111";
const other = "d4444444-4444-4444-8444-444444444444";
const sessionId = "e5555555-5555-4555-8555-555555555555";
const factorId = "f6666666-6666-4666-8666-666666666666";
const challengeId = "a7777777-7777-4777-8777-777777777777";
const env = { OMNI_OWNER_ACCESS_ENABLED: "1", OMNI_APP_ORIGIN: "https://omni.example.test", OMNI_SUPABASE_URL: "https://sample.supabase.co", OMNI_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic", OMNI_OWNER_ID: ownerId, OMNI_OWNER_EMAIL: "owner@example.test" };
const config = readFoundationConfig(env)!;
const base = "/api/omni/v1";
const now = () => Math.floor(Date.now() / 1000);
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
type Claims = Record<string, unknown>;
const claims = (over: Claims = {}): Claims => ({ sub: ownerId, role: "authenticated", aal: "aal2", session_id: sessionId, is_anonymous: false, iat: now() - 30, exp: now() + 3000, ...over });
const jwt = (c: Claims) => [b64({ alg: "none" }), b64(c), "synthetic-signature"].join(".");
const without = (key: string) => { const c = claims(); delete c[key]; return c; };
const user = { id: ownerId, email: "owner@example.test", email_confirmed_at: "2026-01-01T00:00:00Z", role: "authenticated" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const active = () => ({ active: true, expiresAt: new Date(Date.now() + 600_000).toISOString() });
function req(path: string, token: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) {
  return new Request(env.OMNI_APP_ORIGIN + path, { method, headers: { Origin: env.OMNI_APP_ORIGIN, Cookie: "__Host-omni-access=" + token, ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
/** Upstream stand-in. status: answer to session_status; revoke: answer to revoke_sessions; data: other RPC answers. */
function upstream(opts: { status?: () => Response; revoke?: () => Response; data?: () => Response } = {}) {
  return vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input), body = String(init?.body ?? "");
    if (url.endsWith("/auth/v1/user")) return reply(user);
    if (body.includes('"session_status"')) return (opts.status ?? (() => reply(active())))();
    if (body.includes('"revoke_sessions"')) return (opts.revoke ?? (() => reply({ revoked: true })))();
    if (url.includes("/auth/v1/logout")) return reply({});
    return (opts.data ?? (() => reply([])))();
  });
}
const cleared = (res: Response | null) => res?.headers.get("Set-Cookie")?.includes("Max-Age=0") === true;

describe("G1 session assurance: token rules", () => {
  it("accepts only an owner token at aal2 or higher, bound to a session, at most one hour old", () => {
    expect(assuredSeconds(jwt(claims()), config)).toBeGreaterThan(0);
    expect(assuredSeconds(jwt(claims({ aal: "aal3" })), config)).toBeGreaterThan(0);
    const refused: Claims[] = [
      claims({ aal: "aal1" }), without("aal"), without("session_id"), claims({ session_id: "not-a-uuid" }),
      claims({ sub: other }), claims({ role: "anon" }), claims({ is_anonymous: true }), without("is_anonymous"),
      claims({ exp: now() - 1 }), claims({ iat: now() - 3600, exp: now() + 60 }), claims({ iat: now() - 10, exp: now() + 3600 }),
      claims({ iat: now() + 120, exp: now() + 600 }), claims({ iat: "now" }), without("exp"),
    ];
    for (const c of refused) expect(assuredSeconds(jwt(c), config)).toBeNull();
    for (const bad of ["", "a.b", "a.b.c.d", "a.!!!.c", "a." + Buffer.from("not json").toString("base64url") + ".c"]) expect(assuredSeconds(bad, config)).toBeNull();
  });
  it("never allows more than the time left in the hour that began when the token was issued", () => {
    expect(assuredSeconds(jwt(claims({ iat: now() - 3000, exp: now() + 600 })), config)).toBeLessThanOrEqual(600);
    expect(assuredSeconds(jwt(claims({ iat: now() - 3500, exp: now() + 100 })), config)).toBeLessThanOrEqual(100);
  });
  it("refuses a weak or stale token before any upstream call, on pages and on the API", async () => {
    for (const c of [claims({ aal: "aal1" }), without("session_id"), claims({ iat: now() - 3601, exp: now() + 10 })]) {
      const f = upstream();
      const api = await foundationBoundary(req(base + "/projects", jwt(c)), env, f);
      expect(api?.status).toBe(401); expect(cleared(api)).toBe(true);
      const page = await foundationBoundary(req("/control/settings", jwt(c)), env, f);
      expect(page?.status).toBe(303); expect(page?.headers.get("Location")).toBe(base + "/auth/login");
      expect(f).not.toHaveBeenCalled();
    }
  });
});

describe("G1 session assurance: membership and revocation at every boundary", () => {
  it("asks the database about the session on every page and session endpoint", async () => {
    const f = upstream();
    expect(await foundationBoundary(req("/intelligence/memory", jwt(claims())), env, f)).toBeNull();
    expect(await (await foundationBoundary(req(base + "/auth/session", jwt(claims())), env, f))?.json()).toEqual({ mode: "owner" });
    const statusCalls = f.mock.calls.filter(([, init]) => String(init?.body ?? "").includes('"session_status"'));
    expect(statusCalls).toHaveLength(2);
    for (const [url, init] of statusCalls) {
      expect(url).toBe(env.OMNI_SUPABASE_URL + "/rest/v1/rpc/omni_g1");
      expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer " + jwt(claims()));
      expect(JSON.parse(String(init?.body))).toEqual({ operation: "session_status", payload: {} });
    }
  });
  it("refuses a revoked session or removed membership immediately, clearing the cookie", async () => {
    const f = upstream({ status: () => reply({ code: "PT403" }, 403) });
    const page = await foundationBoundary(req("/", jwt(claims())), env, f);
    expect(page?.status).toBe(303); expect(cleared(page)).toBe(true);
    const api = await foundationBoundary(req(base + "/auth/session", jwt(claims())), env, f);
    expect(api?.status).toBe(401); expect(cleared(api)).toBe(true);
  });
  it("treats a database refusal of a data operation as the end of the session", async () => {
    const f = upstream({ data: () => reply({ code: "PT403" }, 403) });
    const res = await foundationBoundary(req(base + "/projects", jwt(claims())), env, f);
    expect(res?.status).toBe(403); expect(cleared(res)).toBe(true);
    const conflict = await foundationBoundary(req(base + "/projects", jwt(claims())), env, upstream({ data: () => reply({}, 409) }));
    expect(conflict?.status).toBe(409); expect(conflict?.headers.get("Set-Cookie")).toBeNull();
  });
  it("fails closed when the session check is unavailable, unknown to the database or malformed", async () => {
    for (const status of [() => reply({}, 500), () => reply({ code: "PT400" }, 400), () => reply({ active: true }), () => reply({ active: true, expiresAt: "soon" }), () => reply({ ...active(), ownerId })]) {
      const f = upstream({ status });
      expect((await foundationBoundary(req(base + "/auth/session", jwt(claims())), env, f))?.status).toBe(503);
      expect((await foundationBoundary(req("/control/settings", jwt(claims())), env, f))?.status).toBe(503);
    }
    const expired = upstream({ status: () => reply({ active: true, expiresAt: new Date(Date.now() - 1000).toISOString() }) });
    expect((await foundationBoundary(req(base + "/auth/session", jwt(claims())), env, expired))?.status).toBe(401);
  });
  it("refuses mutations that a browser reports as same-site or cross-site, and a missing origin", async () => {
    const f = upstream();
    for (const headers of [{ "Sec-Fetch-Site": "same-site" }, { "Sec-Fetch-Site": "cross-site" }, { Origin: "null" }]) {
      expect((await foundationBoundary(req(base + "/auth/logout", jwt(claims()), "POST", undefined, headers), env, f))?.status).toBe(403);
    }
    expect(f).not.toHaveBeenCalled();
    expect((await foundationBoundary(req(base + "/auth/logout", jwt(claims()), "POST", undefined, { "Sec-Fetch-Site": "same-origin" }), env, f))?.status).toBe(303);
  });
});

describe("G1 session assurance: sign-out revokes", () => {
  it("records the revocation in the database first, then ends provider sessions everywhere", async () => {
    const f = upstream();
    const res = await foundationBoundary(req(base + "/auth/logout", jwt(claims()), "POST"), env, f);
    expect(res?.status).toBe(303); expect(cleared(res)).toBe(true);
    const order = f.mock.calls.map(([url, init]) => String(init?.body ?? "").includes('"revoke_sessions"') ? "revoke" : String(url).includes("/logout?scope=global") ? "provider-global" : "other");
    expect(order.indexOf("revoke")).toBeGreaterThan(-1);
    expect(order.indexOf("provider-global")).toBeGreaterThan(order.indexOf("revoke"));
  });
  it("never reports a sign-out as complete when the revocation was not recorded", async () => {
    for (const revoke of [() => reply({}, 500), () => reply({ revoked: false }), () => { throw new Error("network"); }]) {
      const res = await foundationBoundary(req(base + "/auth/logout", jwt(claims()), "POST"), env, upstream({ revoke }));
      expect(res?.status).toBe(503); expect(await res?.json()).toEqual({ error: "revocation-unconfirmed" }); expect(cleared(res)).toBe(true);
    }
  });
});

describe("G1 session assurance: sign-in requires a verified second factor", () => {
  const aal1 = jwt(claims({ aal: "aal1" }));
  const aal2 = jwt(claims());
  const withFactor = { ...user, factors: [{ id: factorId, factor_type: "totp", status: "verified" }] };
  function login(fields: Record<string, string>) {
    return new Request(env.OMNI_APP_ORIGIN + base + "/auth/login", { method: "POST", headers: { Origin: env.OMNI_APP_ORIGIN, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields) });
  }
  const fields = { email: user.email, password: "synthetic-password", code: "123456" };
  function provider(opts: { factors?: unknown; verify?: () => Response; status?: () => Response; challenge?: () => Response } = {}) {
    return vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input), body = String(init?.body ?? "");
      if (url.includes("/token?grant_type=password")) return reply({ access_token: aal1, refresh_token: "synthetic-refresh-1", expires_in: 3600, user: opts.factors === undefined ? withFactor : { ...user, factors: opts.factors } });
      if (url.endsWith(`/factors/${factorId}/challenge`)) return (opts.challenge ?? (() => reply({ id: challengeId })))();
      if (url.endsWith(`/factors/${factorId}/verify`)) return (opts.verify ?? (() => reply({ access_token: aal2, refresh_token: "synthetic-refresh-2", expires_in: 3600, user: withFactor })))();
      if (body.includes('"session_status"')) return (opts.status ?? (() => reply(active())))();
      return reply({});
    });
  }
  const urls = (f: ReturnType<typeof provider>) => f.mock.calls.map(([url]) => String(url));

  it("sends nothing to the provider without a six-digit code", async () => {
    for (const code of ["", "12345", "1234567", "abcdef"]) {
      const f = provider();
      const res = await foundationBoundary(login({ ...fields, code }), env, f);
      expect(res?.status).toBe(401); expect(res?.headers.get("Set-Cookie")).toBeNull(); expect(f).not.toHaveBeenCalled();
    }
  });
  it("sets the cookie only from the second-factor token, checked by the database, never the password-only token", async () => {
    const f = provider();
    const res = await foundationBoundary(login(fields), env, f);
    expect(res?.status).toBe(303);
    const set = res?.headers.get("Set-Cookie") ?? "";
    expect(set).toContain("__Host-omni-access=" + aal2 + ";"); expect(set).not.toContain(aal1); expect(set).not.toContain("synthetic-refresh");
    expect(Number(/Max-Age=(\d+)/.exec(set)?.[1])).toBeLessThanOrEqual(3000);
    expect(set).toContain("Path=/; Secure; HttpOnly; SameSite=Strict");
    const verify = f.mock.calls.find(([url]) => String(url).endsWith("/verify"))!;
    expect(JSON.parse(String(verify[1]?.body))).toEqual({ challenge_id: challengeId, code: "123456" });
    expect(new Headers(verify[1]?.headers).get("Authorization")).toBe("Bearer " + aal1);
    const status = f.mock.calls.find(([, init]) => String(init?.body ?? "").includes('"session_status"'))!;
    expect(new Headers(status[1]?.headers).get("Authorization")).toBe("Bearer " + aal2);
  });
  it("never enrols a factor: an account without a verified authenticator cannot sign in", async () => {
    for (const factors of [[], null, [{ id: factorId, factor_type: "totp", status: "unverified" }], [{ id: factorId, factor_type: "phone", status: "verified" }]]) {
      const f = provider({ factors });
      const res = await foundationBoundary(login(fields), env, f);
      expect(res?.status).toBe(401); expect(res?.headers.get("Set-Cookie")).toBeNull();
      expect(urls(f).some(u => u.includes("/factors"))).toBe(false);
      expect(urls(f).at(-1)).toContain("/auth/v1/logout?scope=local");
    }
  });
  it("refuses a wrong code, a failed challenge, a token that is still aal1, another user or an over-long token", async () => {
    const cases = [
      { verify: () => reply({ error: "invalid" }, 422) },
      { challenge: () => reply({}, 500) },
      { verify: () => reply({ access_token: aal1, expires_in: 3600, user: withFactor }) },
      { verify: () => reply({ access_token: aal2, expires_in: 3600, user: { ...withFactor, id: other } }) },
      { verify: () => reply({ access_token: aal2, expires_in: 7200, user: withFactor }) },
      { verify: () => { throw new Error("network"); } },
    ];
    for (const opts of cases) {
      const f = provider(opts);
      const res = await foundationBoundary(login(fields), env, f);
      expect(res?.status).toBe(401); expect(res?.headers.get("Set-Cookie")).toBeNull();
      expect(urls(f).at(-1)).toContain("/auth/v1/logout?scope=local");
    }
  });
  it("refuses sign-in when the database does not confirm membership and session, or cannot be asked", async () => {
    for (const status of [() => reply({ code: "PT403" }, 403), () => reply({}, 500), () => reply({ code: "PT400" }, 400)]) {
      const f = provider({ status });
      const res = await foundationBoundary(login(fields), env, f);
      expect(res?.status).toBe(401); expect(res?.headers.get("Set-Cookie")).toBeNull();
      expect(urls(f).at(-1)).toContain("/auth/v1/logout?scope=local");
    }
  });
  it("stays inactive while the commissioning gate is off, whatever token is presented", async () => {
    const f = upstream();
    const off = { ...env, OMNI_OWNER_ACCESS_ENABLED: "0" };
    for (const [path, method] of [[base + "/auth/session", "GET"], [base + "/projects", "GET"], [base + "/auth/logout", "POST"], [base + "/auth/login", "POST"]] as const) {
      expect((await foundationBoundary(req(path, jwt(claims()), method), off, f))?.status).toBe(503);
    }
    expect(f).not.toHaveBeenCalled();
  });
});
