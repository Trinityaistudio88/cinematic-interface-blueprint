// Server-only entry. Never import this module from a browser component.
import { z } from "zod";
import { memoryDelete, memoryInput, memoryRow, memoryUpdate, projectInput, projectRow, uuid } from "../contracts/foundation";

type Env = Record<string, unknown>;
export interface FoundationConfig { origin: string; supabase: string; publishableKey: string; ownerId: string; ownerEmail: string }
const COOKIE = "__Host-omni-access";
const BASE = "/api/omni/v1";
const BODY_LIMIT = 100_000;
const NO_STORE = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY" };
const get = (env: Env, key: string) => typeof env[key] === "string" ? env[key] as string : "";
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
    const validHost = /^[a-z0-9-]+\.supabase\.co$/.test(supabase.hostname) ||
      (managedMatch && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(supabase.hostname) && /[a-z]/.test(supabase.hostname) && !supabase.hostname.endsWith(".localhost"));
    if (origin.protocol !== "https:" || origin.origin !== origin.href.replace(/\/$/, "") ||
        supabase.protocol !== "https:" || supabase.port || !validHost ||
        supabase.origin !== supabase.href.replace(/\/$/, "") || !uuid.safeParse(ownerId).success ||
        !z.string().email().safeParse(ownerEmail).success ||
        !publishableKey.startsWith("sb_publishable_")) return null;
    return { origin: origin.origin, supabase: supabase.origin, ownerId, ownerEmail, publishableKey };
  } catch { return null; }
}
function json(status: number, value: unknown, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(value), { status, headers: { ...NO_STORE, "Content-Type": "application/json", ...headers } });
}
function redirect(location: string, headers: HeadersInit = {}) {
  return new Response(null, { status: 303, headers: { ...NO_STORE, Location: location, ...headers } });
}
function cookie(value: string, age: number) {
  return `${COOKIE}=${value}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
}
function accessToken(request: Request): string | null {
  const matches = (request.headers.get("Cookie") ?? "").split(";").map(s => s.trim()).filter(s => s.startsWith(COOKIE + "="));
  if (matches.length !== 1) return null;
  const token = matches[0]!.slice(COOKIE.length + 1);
  return /^[A-Za-z0-9_.-]{20,3800}$/.test(token) ? token : null;
}
function sameOrigin(request: Request, config: FoundationConfig) {
  return request.headers.get("Origin") === config.origin && request.headers.get("Sec-Fetch-Site") !== "cross-site";
}
async function readBody(request: Request): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("body");
  if (Number(request.headers.get("Content-Length") ?? 0) > BODY_LIMIT) throw new Error("size");
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > BODY_LIMIT) { await reader.cancel(); throw new Error("size"); }
      chunks.push(part.value);
    }
    const joined = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.length; }
    return new TextDecoder("utf-8", { fatal: true }).decode(joined);
  } finally { reader.releaseLock(); }
}
const userShape = z.object({ id: uuid, email: z.string().email(), email_confirmed_at: z.string().min(1), role: z.literal("authenticated") });
const authShape = z.object({ access_token: z.string().regex(/^[A-Za-z0-9_.-]{20,3800}$/), expires_in: z.number().int().positive(), user: userShape });
function owner(user: z.infer<typeof userShape>, config: FoundationConfig) {
  return user.id === config.ownerId && user.email.toLowerCase() === config.ownerEmail;
}
function loginPage(status = 200, failed = false, configured = true) {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TRINITY OMNI — Owner access</title><style> *{box-sizing:border-box}body{margin:0;background:#000;color:#f4f3ef;font:16px system-ui;min-height:100dvh;display:grid;place-items:center;padding:24px}main{width:min(100%,420px);padding:32px;border:1px solid #393939;border-radius:12px;background:#101010}p{line-height:1.6;color:#b3b3b3}h1{font-size:28px;margin:12px 0}label{display:block;margin:18px 0 6px}input,button{width:100%;font:inherit;padding:12px;border-radius:6px}input{background:#000;color:#fff;border:1px solid #777}button{background:#ff6a00;color:#000;border:0;font-weight:700;margin-top:24px}a{color:#ff9e55}strong{color:#ff8a33} :focus-visible{outline:3px solid #ffb47b;outline-offset:3px}</style><main><strong>TRINITY OMNI</strong><h1>Private owner access</h1>${configured ? `<p>Sign in with your provisioned owner account. Registration is not available here.</p>${failed ? '<p role="alert">Unable to sign in. Check your credentials or try again later.</p>' : ''}<form method="post" action="${BASE}/auth/login"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required maxlength="254"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="256"><button>Sign in securely</button></form>` : '<p role="alert">Owner access has not been provisioned. Configure the authorized Lovable backend before using private data.</p>'}</main></html>`;
  return new Response(html, { status, headers: { ...NO_STORE, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
}
type Fetcher = typeof fetch;
async function upstream(config: FoundationConfig, f: Fetcher, path: string, token?: string, body?: unknown) {
  const headers: Record<string,string> = { apikey: config.publishableKey, Accept: "application/json" };
  if (token) headers["Authorization"] = "Bearer " + token;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return f(config.supabase + path, {
    method: body === undefined ? "GET" : "POST", headers, redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(12000), ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
async function verified(request: Request, config: FoundationConfig, f: Fetcher) {
  const token = accessToken(request);
  if (!token) return null;
  const res = await upstream(config, f, "/auth/v1/user", token);
  if (!res.ok) { if (res.status >= 500 || res.status === 429) throw new Error("auth-unavailable"); return null; }
  const parsed = userShape.safeParse(await res.json());
  return parsed.success && owner(parsed.data, config) ? token : null;
}
const isAppRoute = (path: string) => path === "/" || /^\/(command|intelligence|developer|studio|automation|control)(\/|$)/.test(path);
/** null delegates static assets and framework routes; all foundation endpoints fail closed. */
export async function foundationBoundary(request: Request, env: Env, f: Fetcher = fetch): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  const api = path === BASE || path.startsWith(BASE + "/");
  const app = isAppRoute(path) || (request.method === "GET" && request.headers.get("Accept")?.includes("text/html"));
  if (!api && !app) return null;
  // Merging code is not activation. Owner access stays disabled until commissioning is signed off.
  const activated = get(env, "OMNI_OWNER_ACCESS_ENABLED") === "1";
  const config = activated ? readFoundationConfig(env) : null;
  const loopbackPreview = get(env, "OMNI_PREVIEW_MODE") === "1" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // Only this existing, explicitly configured Lovable preview may show session-only demo UI.
  // No owner token, secret or persistence operation is accepted in either preview mode.
  const managedPreviewOrigin = "https://id-preview--7ef52f1c-4955-4241-9afc-0ccc94ce85cf.lovable.app";
  const managedPreview = url.origin === managedPreviewOrigin && get(env, "OMNI_APP_ORIGIN") === managedPreviewOrigin;
  const preview = !activated && (loopbackPreview || managedPreview);
  if (preview) {
    if (!api) return null;
    return path === BASE + "/auth/session" && request.method === "GET" ? json(200, { mode: "preview" }) : json(503, { error: "not-configured" });
  }
  if (!config) return api ? json(503, { error: "not-configured" }) : loginPage(503, false, false);
  // Do not trust Host/forwarding headers to set the allowed mutation origin.
  if (url.origin !== config.origin) return json(403, { error: "origin-denied" });
  try {
    if (path === BASE + "/auth/login") {
      if (request.method === "GET") return loginPage();
      if (request.method !== "POST") return json(405, { error: "method" });
      if (!sameOrigin(request, config)) return json(403, { error: "origin-denied" });
      if (!request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded")) return json(415, { error: "content-type" });
      const body = new URLSearchParams(await readBody(request));
      const email = body.get("email")?.trim().toLowerCase(), password = body.get("password");
      if (email !== config.ownerEmail || !password || password.length > 256) return loginPage(401, true);
      const res = await upstream(config, f, "/auth/v1/token?grant_type=password", undefined, { email, password });
      if (!res.ok) return loginPage(401, true);
      const parsed = authShape.safeParse(await res.json());
      if (!parsed.success || !owner(parsed.data.user, config)) return loginPage(401, true);
      return redirect("/", { "Set-Cookie": cookie(parsed.data.access_token, Math.min(parsed.data.expires_in, 3600)) });
    }
    if (api && !["GET", "HEAD"].includes(request.method) && !sameOrigin(request, config)) return json(403, { error: "origin-denied" });
    const token = await verified(request, config, f);
    if (!token) return api ? json(401, { error: "unauthorized" }, { "Set-Cookie": cookie("", 0) }) : redirect(BASE + "/auth/login", { "Set-Cookie": cookie("", 0) });
    if (!api) return null;
    if (path === BASE + "/auth/session" && request.method === "GET") return json(200, { mode: "owner" });
    if (path === BASE + "/auth/logout" && request.method === "POST") {
      // Clear the browser regardless; no claim of immediate access-token invalidation.
      try { await upstream(config, f, "/auth/v1/logout?scope=local", token, {}); } catch { /* expires within one hour */ }
      return redirect(BASE + "/auth/login", { "Set-Cookie": cookie("", 0) });
    }
    const method = request.method;
    const resource = path.slice(BASE.length);
    const projectFilter = () => {
      const value = url.searchParams.get("projectId");
      return value === null ? null : uuid.parse(value);
    };
    const payload = async () => {
      if (!request.headers.get("Content-Type")?.startsWith("application/json")) throw new Error("content-type");
      return JSON.parse(await readBody(request)) as unknown;
    };
    // RPCs must run as the authenticated caller, enforcing RLS, scope, optimistic revisions and audit in one transaction.
    let operation: string, args: unknown, output: z.ZodType;
    if (resource === "/projects" && method === "GET") { operation = "list_projects"; args = {}; output = z.array(projectRow).max(500); }
    else if (resource === "/projects" && method === "POST") { operation = "create_project"; args = projectInput.parse(await payload()); output = projectRow; }
    else if (resource === "/memory" && method === "GET") { operation = "list_memory"; args = { projectId: projectFilter() }; output = z.array(memoryRow).max(500); }
    else if (resource === "/memory" && method === "POST") { operation = "create_memory"; args = memoryInput.parse(await payload()); output = memoryRow; }
    else if (resource === "/memory" && method === "PATCH") { operation = "update_memory"; args = memoryUpdate.parse(await payload()); output = memoryRow; }
    else if (resource === "/memory" && method === "DELETE") { operation = "delete_memory"; args = memoryDelete.parse(await payload()); output = z.object({ deleted: z.literal(true) }).strict(); }
    else return json(404, { error: "not-found" });
    const res = await upstream(config, f, "/rest/v1/rpc/omni_g1", token, { operation, payload: args });
    if (!res.ok) {
      const status = res.status === 409 ? 409 : res.status === 403 ? 403 : 503;
      return json(status, { error: status === 409 ? "conflict" : status === 403 ? "permission-denied" : "storage-unavailable" });
    }
    const parsed = output.safeParse(await res.json());
    if (!parsed.success) return json(502, { error: "invalid-storage-response" });
    // Verify scope on the output even if a future RPC adapter is faulty.
    if (operation === "list_memory") {
      const expected = projectFilter();
      if (!z.array(memoryRow).parse(parsed.data).every(row=>row.projectId===expected)) return json(502, { error: "invalid-storage-scope" });
    } else if (operation === "create_memory") {
      if (memoryRow.parse(parsed.data).projectId !== memoryInput.parse(args).projectId) return json(502, { error: "invalid-storage-scope" });
    } else if (operation === "update_memory") {
      const input = memoryUpdate.parse(args), row = memoryRow.parse(parsed.data);
      if (row.id !== input.id || row.projectId !== input.data.projectId || row.revision !== input.revision+1) return json(502, { error: "invalid-storage-scope" });
    }
    return json(200, parsed.data);
  } catch (error) {
    // Never log payloads, provider errors, credentials or tokens.
    return api ? json(error instanceof z.ZodError || error instanceof SyntaxError || (error instanceof Error && ["size","body","content-type"].includes(error.message)) ? 400 : 503, { error: "request-failed" }) : loginPage(503, false, false);
  }
}
