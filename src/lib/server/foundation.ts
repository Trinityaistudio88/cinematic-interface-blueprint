// Server-only entry. Never import this module from a browser component.
import { z } from "zod";
import {
  memoryDelete,
  memoryInput,
  memoryRow,
  memoryUpdate,
  projectDelete,
  projectInput,
  projectRow,
  projectUpdate,
  uuid,
} from "../contracts/foundation";
import { chatRoute } from "./chat";
import { githubRoute } from "./github";
import { missionRoute } from "./missions";
import { type Env, type Fetcher, get, json, NO_STORE, readBody, readJson, redirect } from "./http";
import { COOKIE, cookie, type FoundationConfig, rpc, rpcFailure, upstream } from "./supabase";
import { engineOperation } from "./engine";

const BASE = "/api/omni/v1";
// Unknown-owner Supabase project: quarantined, never a valid backend for this app.
// Fail closed if it is configured, in either the OMNI_* or managed SUPABASE_URL
// name. See docs/SUPABASE_MAPPING.md; removing this guard needs owner approval
// of a verified project mapping, not just a config edit.
const QUARANTINED_SUPABASE_HOST = "kvzcwvwktqplwgdrqfhz.supabase.co";
const LOGIN = BASE + "/auth/login",
  ENROL = BASE + "/auth/enrol";
export type { FoundationConfig };
export function readFoundationConfig(env: Env): FoundationConfig | null {
  try {
    const origin = new URL(get(env, "OMNI_APP_ORIGIN"));
    const supabase = new URL(get(env, "OMNI_SUPABASE_URL"));
    const ownerId = get(env, "OMNI_OWNER_ID");
    const ownerEmail = get(env, "OMNI_OWNER_EMAIL").trim().toLowerCase();
    const publishableKey = get(env, "OMNI_SUPABASE_PUBLISHABLE_KEY");
    // A managed custom origin must exactly match the independently supplied Lovable runtime URL.
    // Never accept a client-supplied URL; the canonical Supabase domain remains supported.
    const managedURL = get(env, "SUPABASE_URL");
    const managedMatch = managedURL === supabase.origin || managedURL === supabase.origin + "/";
    const validHost =
      /^[a-z0-9-]+\.supabase\.co$/.test(supabase.hostname) ||
      (managedMatch &&
        /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(supabase.hostname) &&
        /[a-z]/.test(supabase.hostname) &&
        !supabase.hostname.endsWith(".localhost"));
    if (
      supabase.hostname === QUARANTINED_SUPABASE_HOST ||
      managedURL.includes(QUARANTINED_SUPABASE_HOST) ||
      origin.protocol !== "https:" ||
      origin.origin !== origin.href.replace(/\/$/, "") ||
      supabase.protocol !== "https:" ||
      supabase.port ||
      !validHost ||
      supabase.origin !== supabase.href.replace(/\/$/, "") ||
      !uuid.safeParse(ownerId).success ||
      !z.string().email().safeParse(ownerEmail).success ||
      !publishableKey.startsWith("sb_publishable_")
    )
      return null;
    return {
      origin: origin.origin,
      supabase: supabase.origin,
      ownerId,
      ownerEmail,
      publishableKey,
    };
  } catch {
    return null;
  }
}
function accessToken(request: Request): string | null {
  const matches = (request.headers.get("Cookie") ?? "")
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.startsWith(COOKIE + "="));
  if (matches.length !== 1) return null;
  const token = matches[0]!.slice(COOKIE.length + 1);
  return /^[A-Za-z0-9_.-]{20,3800}$/.test(token) ? token : null;
}
function sameOrigin(request: Request, config: FoundationConfig) {
  // Browsers that send Sec-Fetch-Site must report same-origin; same-site and cross-site are refused.
  const site = request.headers.get("Sec-Fetch-Site");
  return (
    request.headers.get("Origin") === config.origin && (site === null || site === "same-origin")
  );
}
const factorShape = z.object({ id: uuid, factor_type: z.string(), status: z.string() });
const userShape = z.object({
  id: uuid,
  email: z.string().email(),
  email_confirmed_at: z.string().min(1),
  role: z.literal("authenticated"),
  factors: z.array(factorShape).max(50).nullish(),
});
const authShape = z.object({
  access_token: z.string().regex(/^[A-Za-z0-9_.-]{20,3800}$/),
  expires_in: z.number().int().positive(),
  user: userShape,
});
function owner(user: z.infer<typeof userShape>, config: FoundationConfig) {
  return user.id === config.ownerId && user.email.toLowerCase() === config.ownerEmail;
}
// Session assurance. A token is only usable when the provider issued it for the owner at
// verified second-factor level (aal2+), bound to a session, and it is at most one hour old.
// These claims are read only as a pre-filter and after-check: the provider validates the
// signature (/auth/v1/user) and the database re-checks every rule against the live session,
// membership and revocation ledger (omni_private.session_expiry). Anything uncertain denies.
const SESSION_SECONDS = 3600,
  CLOCK_SKEW_SECONDS = 60;
const claimShape = z.object({
  sub: uuid,
  role: z.literal("authenticated"),
  aal: z.enum(["aal2", "aal3"]),
  session_id: uuid,
  iat: z.number().int().positive(),
  exp: z.number().int().positive(),
  is_anonymous: z.literal(false),
});
/** Seconds this token may still be used, or null when it is not an assured owner session token. */
export function assuredSeconds(
  token: string,
  config: FoundationConfig,
  nowMs = Date.now(),
): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const b64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)), (c) =>
      c.charCodeAt(0),
    );
    const parsed = claimShape.safeParse(
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
    );
    if (!parsed.success) return null;
    const c = parsed.data,
      now = Math.floor(nowMs / 1000);
    if (
      c.sub !== config.ownerId ||
      c.exp <= now ||
      c.iat > now + CLOCK_SKEW_SECONDS ||
      now - c.iat >= SESSION_SECONDS ||
      c.exp - c.iat > SESSION_SECONDS
    )
      return null;
    return Math.min(c.exp - now, c.iat + SESSION_SECONDS - now);
  } catch {
    return null;
  }
}
const statusShape = z
  .object({ active: z.literal(true), expiresAt: z.string().datetime({ offset: true }) })
  .strict();
const revokedShape = z.object({ revoked: z.literal(true) }).strict();
function page(title: string, content: string, status = 200) {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TRINITY OMNI — ${title}</title><style> *{box-sizing:border-box}body{margin:0;background:#000;color:#f4f3ef;font:16px system-ui;min-height:100dvh;display:grid;place-items:center;padding:24px}main{width:min(100%,420px);padding:32px;border:1px solid #393939;border-radius:12px;background:#101010}p{line-height:1.6;color:#b3b3b3}h1{font-size:28px;margin:12px 0}label{display:block;margin:18px 0 6px}input,button{width:100%;font:inherit;padding:12px;border-radius:6px}input{background:#000;color:#fff;border:1px solid #777}button{background:#ff6a00;color:#000;border:0;font-weight:700;margin-top:24px}a{color:#ff9e55}strong{color:#ff8a33} :focus-visible{outline:3px solid #ffb47b;outline-offset:3px}img{display:block;width:200px;height:200px;background:#fff;margin:12px auto}code{word-break:break-all;color:#ff9e55}</style><main><strong>TRINITY OMNI</strong><h1>${title}</h1>${content}</main></html>`;
  return new Response(html, {
    status,
    headers: {
      ...NO_STORE,
      "Referrer-Policy": "same-origin",
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}
const credentialFields = `<label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required maxlength="254"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="256">`;
const codeField = `<label for="code">Authenticator code</label><input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6}" maxlength="6">`;
function loginPage(status = 200, failed = false, configured = true, enrolment = false) {
  return page(
    "Private owner access",
    configured
      ? `<p>Sign in with your provisioned owner account. Registration is not available here.</p>${failed ? '<p role="alert">Unable to sign in. Check your credentials or try again later.</p>' : ""}<form method="post" action="${BASE}/auth/login">${credentialFields}${codeField}<button>Sign in securely</button></form>${enrolment ? `<p>First time here? <a href="${BASE}/auth/enrol">Set up your authenticator</a>.</p>` : ""}`
      : '<p role="alert">Owner access has not been provisioned. Configure the authorized backend before using private data.</p>',
    status,
  );
}
function enrolPage(status = 200, failed = false) {
  return page(
    "Set up your authenticator",
    `<p>Enter your owner email and password. You will then add a key to an authenticator app on your phone.</p>${failed ? '<p role="alert">Setup was not completed. Check your details and start again. An account that already has a working authenticator cannot add another here.</p>' : ""}<form method="post" action="${ENROL}">${credentialFields}<button>Continue</button></form>`,
    status,
  );
}
/** Asks the database, as the caller, whether this exact session is an assured, unrevoked owner session. */
async function sessionActive(
  config: FoundationConfig,
  f: Fetcher,
  token: string,
): Promise<boolean> {
  const res = await rpc(config, f, token, "omni_g1", "session_status", {});
  if (res.status === 401 || res.status === 403) return false;
  // Any other answer (including a database that does not know the operation yet) is uncertainty.
  if (!res.ok) throw new Error("auth-unavailable");
  const parsed = statusShape.safeParse(await res.json());
  if (!parsed.success) throw new Error("auth-unavailable");
  return Date.parse(parsed.data.expiresAt) > Date.now();
}
async function verified(
  request: Request,
  config: FoundationConfig,
  f: Fetcher,
  checkSession: boolean,
) {
  const token = accessToken(request);
  if (!token || assuredSeconds(token, config) === null) return null;
  const res = await upstream(config, f, "/auth/v1/user", token);
  if (!res.ok) {
    if (res.status >= 500 || res.status === 429) throw new Error("auth-unavailable");
    return null;
  }
  const parsed = userShape.safeParse(await res.json());
  if (!parsed.success || !owner(parsed.data, config)) return null;
  // Pages and session endpoints ask the database directly; data operations are checked by the same
  // database rule inside the operation itself, in the same transaction as the data access.
  if (checkSession && !(await sessionActive(config, f, token))) return null;
  return token;
}
async function abandon(config: FoundationConfig, f: Fetcher, token: string) {
  try {
    await upstream(config, f, "/auth/v1/logout?scope=local", token, {});
  } catch {
    /* expires within one hour */
  }
}
async function secondFactor(
  config: FoundationConfig,
  f: Fetcher,
  aal1: string,
  factorId: string,
  code: string,
) {
  try {
    const challenge = await upstream(config, f, `/auth/v1/factors/${factorId}/challenge`, aal1, {});
    const issued = challenge.ok ? z.object({ id: uuid }).safeParse(await challenge.json()) : null;
    if (!issued?.success) return null;
    const verify = await upstream(config, f, `/auth/v1/factors/${factorId}/verify`, aal1, {
      challenge_id: issued.data.id,
      code,
    });
    const parsed = verify.ok ? authShape.safeParse(await verify.json()) : null;
    return parsed?.success ? parsed.data : null;
  } catch {
    return null; /* treated as a failed second factor */
  }
}
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const enrolledShape = z.object({
  id: uuid,
  totp: z.object({
    qr_code: z
      .string()
      .max(500_000)
      .regex(/^\s*<[?!s][\s\S]*<\/svg>\s*$/),
    secret: z.string().regex(/^[A-Z2-7]{16,128}=*$/),
  }),
});
/** First authenticator for the owner. Open only while its own switch is on, and never for an account
 * that already has a working one. The password is asked for twice so no token is kept between steps. */
async function enrol(request: Request, config: FoundationConfig, f: Fetcher): Promise<Response> {
  const body = new URLSearchParams(await readBody(request));
  const email = body.get("email")?.trim().toLowerCase(),
    password = body.get("password");
  const factorId = body.get("factorId") ?? body.get("factor"),
    code = body.get("code")?.trim() ?? "";
  if (email !== config.ownerEmail || !password || password.length > 256)
    return enrolPage(401, true);
  if (factorId !== null && (!uuid.safeParse(factorId).success || !/^\d{6}$/.test(code)))
    return enrolPage(401, true);
  const res = await upstream(config, f, "/auth/v1/token?grant_type=password", undefined, {
    email,
    password,
  });
  const first = res.ok ? authShape.safeParse(await res.json()) : null;
  if (!first?.success || !owner(first.data.user, config)) return enrolPage(401, true);
  const aal1 = first.data.access_token,
    factors = first.data.user.factors ?? [];
  let last = aal1,
    scope = "local";
  try {
    if (factors.some((x) => x.status === "verified")) return enrolPage(401, true);
    const unfinished = factors.filter((x) => x.factor_type === "totp");
    if (factorId !== null) {
      if (!unfinished.some((x) => x.id === factorId)) return enrolPage(401, true);
      const challenge = await upstream(
        config,
        f,
        `/auth/v1/factors/${factorId}/challenge`,
        aal1,
        {},
      );
      const issued = challenge.ok ? z.object({ id: uuid }).safeParse(await challenge.json()) : null;
      if (!issued?.success) return enrolPage(401, true);
      const verify = await upstream(config, f, `/auth/v1/factors/${factorId}/verify`, aal1, {
        challenge_id: issued.data.id,
        code,
      });
      const done = verify.ok ? authShape.safeParse(await verify.json()) : null;
      if (!done?.success || !owner(done.data.user, config)) return enrolPage(401, true);
      last = done.data.access_token;
      scope = "global";
      return page(
        "Authenticator connected",
        `<p>Now turn off OMNI_OWNER_ENROLMENT_ENABLED in the server settings, then <a href="${LOGIN}">sign in</a> with a new code.</p>`,
      );
    }
    for (const old of unfinished)
      await upstream(config, f, `/auth/v1/factors/${old.id}`, aal1, undefined, "DELETE");
    const created = await upstream(config, f, "/auth/v1/factors", aal1, {
      factor_type: "totp",
      friendly_name: "Trinity Omni",
      issuer: "Trinity Omni",
    });
    const made = created.ok ? enrolledShape.safeParse(await created.json()) : null;
    if (!made?.success) return enrolPage(503, true);
    const { id, totp } = made.data;
    // As an image the drawing cannot run anything, whatever it contains.
    const picture = btoa(
      Array.from(new TextEncoder().encode(totp.qr_code), (b) => String.fromCharCode(b)).join(""),
    );
    return page(
      "Add this key",
      `<p>Scan the picture with your authenticator app, or type the key. It is shown only once.</p><img alt="Authenticator setup picture" src="data:image/svg+xml;base64,${picture}"><code>${totp.secret.match(/.{1,4}/g)!.join(" ")}</code><form method="post" action="${ENROL}"><input type="hidden" name="factorId" value="${id}">${credentialFields}${codeField}<button>Finish setup</button></form>`,
    );
  } finally {
    try {
      await upstream(config, f, "/auth/v1/logout?scope=" + scope, last, {});
    } catch {
      /* expires within one hour */
    }
  }
}
const isAppRoute = (path: string) =>
  path === "/" || /^\/(command|intelligence|developer|studio|automation|control)(\/|$)/.test(path);
/** null delegates static assets and framework routes; all foundation endpoints fail closed. */
export async function foundationBoundary(
  request: Request,
  env: Env,
  f: Fetcher = fetch,
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  const api = path === BASE || path.startsWith(BASE + "/");
  // Default deny: no other API or server-function surface exists, so none may appear by accident.
  if (!api && (path === "/api" || path.startsWith("/api/") || path.startsWith("/_serverFn")))
    return json(404, { error: "not-found" });
  const app =
    isAppRoute(path) ||
    (request.method === "GET" && request.headers.get("Accept")?.includes("text/html"));
  if (!api && !app) return null;
  // Merging code is not activation. Owner access stays disabled until commissioning is signed off.
  const activated = get(env, "OMNI_OWNER_ACCESS_ENABLED") === "1";
  const config = activated ? readFoundationConfig(env) : null;
  const loopbackPreview =
    get(env, "OMNI_PREVIEW_MODE") === "1" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // Only this existing, explicitly configured Lovable preview may show session-only demo UI.
  // No owner token, secret or persistence operation is accepted in either preview mode.
  const managedPreviewOrigin =
    "https://id-preview--7ef52f1c-4955-4241-9afc-0ccc94ce85cf.lovable.app";
  const managedPreview =
    url.origin === managedPreviewOrigin && get(env, "OMNI_APP_ORIGIN") === managedPreviewOrigin;
  const preview = !activated && (loopbackPreview || managedPreview);
  if (preview) {
    if (!api) return null;
    return path === BASE + "/auth/session" && request.method === "GET"
      ? json(200, { mode: "preview" })
      : json(503, { error: "not-configured" });
  }
  if (!config) return api ? json(503, { error: "not-configured" }) : loginPage(503, false, false);
  // Do not trust Host/forwarding headers to set the allowed mutation origin.
  if (url.origin !== config.origin) return json(403, { error: "origin-denied" });
  const enrolment =
    get(env, "OMNI_OWNER_ENROLMENT_ENABLED") === "1" || get(env, "OMNI_MFA_ENROLMENT") === "1";
  try {
    if (path === ENROL) {
      if (!enrolment) return json(404, { error: "not-found" });
      if (request.method === "GET") return enrolPage();
      if (request.method !== "POST") return json(405, { error: "method" });
      if (!sameOrigin(request, config)) return json(403, { error: "origin-denied" });
      if (!request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded"))
        return json(415, { error: "content-type" });
      return await enrol(request, config, f);
    }
    if (path === LOGIN) {
      if (request.method === "GET") return loginPage(200, false, true, enrolment);
      if (request.method !== "POST") return json(405, { error: "method" });
      if (!sameOrigin(request, config)) return json(403, { error: "origin-denied" });
      if (!request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded"))
        return json(415, { error: "content-type" });
      const body = new URLSearchParams(await readBody(request));
      const email = body.get("email")?.trim().toLowerCase(),
        password = body.get("password"),
        code = body.get("code")?.trim() ?? "";
      // The second factor is mandatory: without a well-formed code nothing is sent to the provider.
      if (
        email !== config.ownerEmail ||
        !password ||
        password.length > 256 ||
        !/^\d{6}$/.test(code)
      )
        return loginPage(401, true);
      const res = await upstream(config, f, "/auth/v1/token?grant_type=password", undefined, {
        email,
        password,
      });
      if (!res.ok) return loginPage(401, true);
      const first = authShape.safeParse(await res.json());
      if (!first.success || !owner(first.data.user, config)) return loginPage(401, true);
      // The password-only (aal1) token never reaches the browser. On any failure below its session is ended.
      const deny = async (token: string) => {
        await abandon(config, f, token);
        return loginPage(401, true);
      };
      const aal1 = first.data.access_token;
      const factor = first.data.user.factors?.find(
        (x) => x.factor_type === "totp" && x.status === "verified",
      );
      // Enrolment happens only on its own route, and only while the server switch is on.
      if (!factor) return deny(aal1);
      const aal2 = await secondFactor(config, f, aal1, factor.id, code);
      if (!aal2 || !owner(aal2.user, config)) return deny(aal1);
      const left = assuredSeconds(aal2.access_token, config);
      let active = false;
      try {
        active =
          left !== null &&
          aal2.expires_in <= SESSION_SECONDS &&
          (await sessionActive(config, f, aal2.access_token));
      } catch {
        /* fail closed */
      }
      if (!active || left === null) return deny(aal2.access_token);
      return redirect("/", {
        "Set-Cookie": cookie(aal2.access_token, Math.min(aal2.expires_in, left)),
      });
    }
    if (api && !["GET", "HEAD"].includes(request.method) && !sameOrigin(request, config))
      return json(403, { error: "origin-denied" });
    // Engine requests need the session answer first; chat/projects/memory re-check in the database.
    const resource = path.slice(BASE.length);
    const engine = path.startsWith(BASE + "/engine/");
    const dataOperation =
      api &&
      (/^\/(projects|memory)$/.test(resource) ||
        (/^\/chat\//.test(resource) && resource !== "/chat/status") ||
        resource === "/missions");
    const token = await verified(request, config, f, !dataOperation);
    if (!token)
      return api
        ? json(401, { error: "unauthorized" }, { "Set-Cookie": cookie("", 0) })
        : redirect(BASE + "/auth/login", { "Set-Cookie": cookie("", 0) });
    if (!api) return null;
    if (path === BASE + "/auth/session" && request.method === "GET")
      return json(200, { mode: "owner" });
    if (path === BASE + "/auth/logout" && request.method === "POST") {
      // 1) Record the revocation in the database: from that instant every earlier session is refused
      //    by the application and by direct RPC alike. 2) End the provider sessions everywhere.
      let revoked = false;
      try {
        const res = await rpc(config, f, token, "omni_g1", "revoke_sessions", {});
        revoked = res.ok && revokedShape.safeParse(await res.json()).success;
      } catch {
        /* reported below */
      }
      try {
        await upstream(config, f, "/auth/v1/logout?scope=global", token, {});
      } catch {
        /* database revocation is authoritative */
      }
      // The browser is always cleared, but success is only reported when the revocation was recorded.
      return revoked
        ? redirect(BASE + "/auth/login", { "Set-Cookie": cookie("", 0) })
        : json(503, { error: "revocation-unconfirmed" }, { "Set-Cookie": cookie("", 0) });
    }
    const method = request.method;
    if (resource.startsWith("/chat/"))
      return await chatRoute(resource, request, env, config, token, f);
    if (resource === "/missions" || resource === "/missions/status")
      return await missionRoute(resource, request, env, config, token, f);
    if (resource.startsWith("/github/")) return await githubRoute(resource, request, env, f);
    const projectFilter = () => {
      const value = url.searchParams.get("projectId");
      return value === null ? null : uuid.parse(value);
    };
    const payload = async () => {
      if (!request.headers.get("Content-Type")?.startsWith("application/json"))
        throw new Error("content-type");
      return JSON.parse(await readBody(request)) as unknown;
    };
    if (engine) {
      const result = await engineOperation(
        request,
        env,
        resource.slice("/engine".length),
        payload,
        f,
      );
      return json(result.status, result.value);
    }
    // RPCs must run as the authenticated caller, enforcing RLS, scope, optimistic revisions and audit in one transaction.
    let operation: string, args: unknown, output: z.ZodType;
    let fn: "omni_g1" | "omni_project" = "omni_g1";
    if (resource === "/projects" && method === "GET") {
      operation = "list_projects";
      args = {};
      output = z.array(projectRow).max(500);
    } else if (resource === "/projects" && method === "POST") {
      operation = "create_project";
      args = projectInput.parse(await readJson(request));
      output = projectRow;
    } else if (resource === "/projects" && method === "PATCH") {
      [fn, operation] = ["omni_project", "update"];
      args = projectUpdate.parse(await readJson(request));
      output = projectRow;
    } else if (resource === "/projects" && method === "DELETE") {
      [fn, operation] = ["omni_project", "delete"];
      args = projectDelete.parse(await readJson(request));
      output = z.object({ deleted: z.literal(true) }).strict();
    } else if (resource === "/memory" && method === "GET") {
      operation = "list_memory";
      args = { projectId: projectFilter() };
      output = z.array(memoryRow).max(500);
    } else if (resource === "/memory" && method === "POST") {
      operation = "create_memory";
      args = memoryInput.parse(await readJson(request));
      output = memoryRow;
    } else if (resource === "/memory" && method === "PATCH") {
      operation = "update_memory";
      args = memoryUpdate.parse(await readJson(request));
      output = memoryRow;
    } else if (resource === "/memory" && method === "DELETE") {
      operation = "delete_memory";
      args = memoryDelete.parse(await readJson(request));
      output = z.object({ deleted: z.literal(true) }).strict();
    } else return json(404, { error: "not-found" });
    const res = await rpc(config, f, token, fn, operation, args);
    if (!res.ok) return rpcFailure(res.status);
    const parsed = output.safeParse(await res.json());
    if (!parsed.success) return json(502, { error: "invalid-storage-response" });
    // Verify scope on the output even if a future RPC adapter is faulty.
    if (operation === "list_memory") {
      const expected = projectFilter();
      if (
        !z
          .array(memoryRow)
          .parse(parsed.data)
          .every((row) => row.projectId === expected)
      )
        return json(502, { error: "invalid-storage-scope" });
    } else if (operation === "create_memory") {
      if (memoryRow.parse(parsed.data).projectId !== memoryInput.parse(args).projectId)
        return json(502, { error: "invalid-storage-scope" });
    } else if (operation === "update_memory") {
      const input = memoryUpdate.parse(args),
        row = memoryRow.parse(parsed.data);
      if (
        row.id !== input.id ||
        row.projectId !== input.data.projectId ||
        row.revision !== input.revision + 1
      )
        return json(502, { error: "invalid-storage-scope" });
    }
    return json(200, parsed.data);
  } catch (error) {
    // Never log payloads, provider errors, credentials or tokens.
    return api
      ? json(
          error instanceof z.ZodError ||
            error instanceof SyntaxError ||
            (error instanceof Error && ["size", "body", "content-type"].includes(error.message))
            ? 400
            : 503,
          { error: "request-failed" },
        )
      : loginPage(503, false, false);
  }
}
