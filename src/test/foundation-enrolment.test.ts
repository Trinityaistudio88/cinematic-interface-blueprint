import { describe, expect, it, vi } from "vitest";
import { foundationBoundary } from "@/lib/server/foundation";

// Synthetic values only. No test contacts a real account or provider.
const ownerId = "a1111111-1111-4111-8111-111111111111";
const factorId = "f6666666-6666-4666-8666-666666666666";
const staleId = "b6666666-6666-4666-8666-666666666666";
const challengeId = "a7777777-7777-4777-8777-777777777777";
const env = {
  OMNI_OWNER_ACCESS_ENABLED: "1",
  OMNI_OWNER_ENROLMENT_ENABLED: "1",
  OMNI_APP_ORIGIN: "https://omni.example.test",
  OMNI_SUPABASE_URL: "https://sample.supabase.co",
  OMNI_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic",
  OMNI_OWNER_ID: ownerId,
  OMNI_OWNER_EMAIL: "owner@example.test",
};
const path = "/api/omni/v1/auth/enrol";
const aal1 = "synthetic-password-only-token";
const aal2 = "synthetic-second-factor-token";
const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const user = {
  id: ownerId,
  email: "owner@example.test",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  role: "authenticated",
};
const unverified = (id: string) => ({ id, factor_type: "totp", status: "unverified" });
const verified = { id: staleId, factor_type: "totp", status: "verified" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const fields = { email: user.email, password: "synthetic <password>" };
function post(body: Record<string, string>, headers: Record<string, string> = {}) {
  return new Request(env.OMNI_APP_ORIGIN + path, {
    method: "POST",
    headers: {
      Origin: env.OMNI_APP_ORIGIN,
      "Content-Type": "application/x-www-form-urlencoded",
      ...headers,
    },
    body: new URLSearchParams(body),
  });
}
const get = () => new Request(env.OMNI_APP_ORIGIN + path);
function provider(
  opts: {
    factors?: unknown[];
    user?: object;
    password?: () => Response;
    enrol?: () => Response;
    verify?: () => Response;
  } = {},
) {
  return vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    if (url.includes("/token?grant_type=password"))
      return (
        opts.password ??
        (() =>
          reply({
            access_token: aal1,
            expires_in: 3600,
            user: { ...user, ...opts.user, factors: opts.factors ?? [] },
          }))
      )();
    if (url.endsWith("/auth/v1/factors") && init?.method === "POST")
      return (
        opts.enrol ??
        (() =>
          reply({
            id: factorId,
            type: "totp",
            totp: {
              qr_code:
                '<?xml version="1.0"?>\n<!-- Generated -->\n<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>',
              secret,
              uri: "otpauth://totp/x",
            },
          }))
      )();
    if (url.endsWith("/challenge")) return reply({ id: challengeId });
    if (url.endsWith("/verify"))
      return (opts.verify ?? (() => reply({ access_token: aal2, expires_in: 3600, user })))();
    return reply({});
  });
}
const calls = (f: ReturnType<typeof provider>) =>
  f.mock.calls.map(
    ([url, init]) =>
      `${init?.method} ${String(url).replace(env.OMNI_SUPABASE_URL + "/auth/v1", "")}`,
  );

describe("G1 authenticator enrolment", () => {
  it("is closed unless both the owner gate and its own switch are on", async () => {
    const f = provider();
    expect(
      (await foundationBoundary(get(), { ...env, OMNI_OWNER_ENROLMENT_ENABLED: "0" }, f))?.status,
    ).toBe(404);
    expect(
      (await foundationBoundary(post(fields), { ...env, OMNI_OWNER_ENROLMENT_ENABLED: "" }, f))
        ?.status,
    ).toBe(404);
    expect(
      (await foundationBoundary(post(fields), { ...env, OMNI_OWNER_ACCESS_ENABLED: "0" }, f))
        ?.status,
    ).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });
  it("offers setup on the sign-in page only while it is open", async () => {
    const login = () => new Request(env.OMNI_APP_ORIGIN + "/api/omni/v1/auth/login");
    expect(await (await foundationBoundary(login(), env))?.text()).toContain(path);
    expect(
      await (
        await foundationBoundary(login(), { ...env, OMNI_OWNER_ENROLMENT_ENABLED: "0" })
      )?.text(),
    ).not.toContain(path);
  });
  // With "no-referrer" a browser posts these forms with "Origin: null", which the boundary refuses.
  it("lets the browser name its own origin when a sign-in or setup form is sent", async () => {
    for (const url of [path, "/api/omni/v1/auth/login"])
      expect(
        (await foundationBoundary(new Request(env.OMNI_APP_ORIGIN + url), env))?.headers.get(
          "Referrer-Policy",
        ),
      ).toBe("same-origin");
  });
  it("refuses another origin and another address before contacting the provider", async () => {
    const f = provider();
    expect(
      (await foundationBoundary(post(fields, { Origin: "https://evil.test" }), env, f))?.status,
    ).toBe(403);
    expect(
      (await foundationBoundary(post({ ...fields, email: "other@example.test" }), env, f))?.status,
    ).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });
  it("shows a new authenticator key once, without a cookie, token or password in the page", async () => {
    const f = provider({ factors: [unverified(staleId)] });
    const res = await foundationBoundary(post(fields), env, f);
    const html = await res!.text();
    expect(res?.status).toBe(200);
    expect(html).toContain(secret.match(/.{4}/g)!.join(" "));
    expect(html).toContain(factorId);
    expect(html).toContain("data:image/svg+xml;base64,");
    expect(html).not.toContain(aal1);
    expect(html).not.toContain("synthetic <password>");
    expect(res?.headers.get("Set-Cookie")).toBeNull();
    expect(res?.headers.get("Cache-Control")).toContain("no-store");
    expect(calls(f)).toEqual([
      "POST /token?grant_type=password",
      "DELETE /factors/" + staleId,
      "POST /factors",
      "POST /logout?scope=local",
    ]);
  });
  it("never replaces an authenticator that already works", async () => {
    for (const body of [fields, { ...fields, factorId, code: "123456" }]) {
      const f = provider({ factors: [verified, unverified(factorId)] });
      const res = await foundationBoundary(post(body), env, f);
      expect(res?.status).toBe(401);
      expect(calls(f)).toEqual(["POST /token?grant_type=password", "POST /logout?scope=local"]);
    }
  });
  it("confirms the code, ends every session and asks for a normal sign-in", async () => {
    const f = provider({ factors: [unverified(factorId)] });
    const res = await foundationBoundary(post({ ...fields, factorId, code: "123456" }), env, f);
    expect(res?.status).toBe(200);
    expect(res?.headers.get("Set-Cookie")).toBeNull();
    expect(await res!.text()).toContain("Authenticator connected");
    const verify = f.mock.calls.find(([url]) =>
      String(url).endsWith(`/factors/${factorId}/verify`),
    )!;
    expect(JSON.parse(String(verify[1]?.body))).toEqual({
      challenge_id: challengeId,
      code: "123456",
    });
    const logout = f.mock.calls.at(-1)!;
    expect(String(logout[0])).toContain("/logout?scope=global");
    expect(new Headers(logout[1]?.headers).get("Authorization")).toBe("Bearer " + aal2);
  });
  it("refuses a wrong code, a key from elsewhere, a wrong password and another user", async () => {
    const confirm = { ...fields, factorId, code: "123456" };
    const cases: Array<[Record<string, string>, Parameters<typeof provider>[0]]> = [
      [confirm, { factors: [unverified(factorId)], verify: () => reply({}, 422) }],
      [confirm, { factors: [unverified(staleId)] }],
      [confirm, { password: () => reply({}, 400) }],
      [confirm, { factors: [unverified(factorId)], user: { id: staleId } }],
      [{ ...confirm, code: "12" }, { factors: [unverified(factorId)] }],
      [{ ...confirm, factorId: "../user" }, { factors: [unverified(factorId)] }],
    ];
    for (const [body, opts] of cases) {
      const res = await foundationBoundary(post(body), env, provider(opts));
      expect(res?.status).toBe(401);
      expect(await res!.text()).not.toContain("Authenticator connected");
    }
  });
  it("does not render a picture or key the provider did not send in the expected form", async () => {
    for (const totp of [
      { qr_code: "<img src=x>", secret },
      { qr_code: "<svg></svg>", secret: "<b>x</b>" },
    ]) {
      const res = await foundationBoundary(
        post(fields),
        env,
        provider({ enrol: () => reply({ id: factorId, type: "totp", totp }) }),
      );
      expect(res?.status).toBe(503);
    }
  });
});
