import { vi } from "vitest";
import { readFoundationConfig } from "@/lib/server/foundation";

// Synthetic values only. No test contacts a real account, provider or database.
export const ownerId = "a1111111-1111-4111-8111-111111111111";
export const other = "d4444444-4444-4444-8444-444444444444";
export const sessionId = "e5555555-5555-4555-8555-555555555555";
export const factorId = "f6666666-6666-4666-8666-666666666666";
export const challengeId = "a7777777-7777-4777-8777-777777777777";
export const env = {
  OMNI_OWNER_ACCESS_ENABLED: "1",
  OMNI_APP_ORIGIN: "https://omni.example.test",
  OMNI_SUPABASE_URL: "https://sample.supabase.co",
  OMNI_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic",
  OMNI_OWNER_ID: ownerId,
  OMNI_OWNER_EMAIL: "owner@example.test",
};
export const config = readFoundationConfig(env)!;
export const base = "/api/omni/v1";
export const now = () => Math.floor(Date.now() / 1000);
export const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
export type Claims = Record<string, unknown>;
export const claims = (over: Claims = {}): Claims => ({
  sub: ownerId,
  role: "authenticated",
  aal: "aal2",
  session_id: sessionId,
  is_anonymous: false,
  iat: now() - 30,
  exp: now() + 3000,
  ...over,
});
export const jwt = (c: Claims) => [b64({ alg: "none" }), b64(c), "synthetic-signature"].join(".");
export const without = (key: string) => {
  const c = claims();
  delete c[key];
  return c;
};
export const user = {
  id: ownerId,
  email: "owner@example.test",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  role: "authenticated",
};
export const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });
export const active = () => ({
  active: true,
  expiresAt: new Date(Date.now() + 600_000).toISOString(),
});
export function req(
  path: string,
  token: string,
  method = "GET",
  body?: unknown,
  headers: Record<string, string> = {},
) {
  return new Request(env.OMNI_APP_ORIGIN + path, {
    method,
    headers: {
      Origin: env.OMNI_APP_ORIGIN,
      Cookie: "__Host-omni-access=" + token,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
/** Upstream stand-in. status: answer to session_status; revoke: answer to revoke_sessions; data: other RPC answers. */
export function upstream(
  opts: { status?: () => Response; revoke?: () => Response; data?: () => Response } = {},
) {
  return vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input),
      body = String(init?.body ?? "");
    if (url.endsWith("/auth/v1/user")) return reply(user);
    if (body.includes('"session_status"')) return (opts.status ?? (() => reply(active())))();
    if (body.includes('"revoke_sessions"'))
      return (opts.revoke ?? (() => reply({ revoked: true })))();
    if (url.includes("/auth/v1/logout")) return reply({});
    return (opts.data ?? (() => reply([])))();
  });
}
export const cleared = (res: Response | null) =>
  res?.headers.get("Set-Cookie")?.includes("Max-Age=0") === true;
