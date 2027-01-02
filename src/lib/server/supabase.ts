// Server-only calls to the data provider, always as the signed-in caller.
import { type Fetcher, json } from "./http";

export interface FoundationConfig {
  origin: string;
  supabase: string;
  publishableKey: string;
  ownerId: string;
  ownerEmail: string;
}

export const COOKIE = "__Host-omni-access";
export function cookie(value: string, age: number) {
  return `${COOKIE}=${value}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
}

export async function upstream(
  config: Pick<FoundationConfig, "supabase" | "publishableKey">,
  f: Fetcher,
  path: string,
  token?: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
) {
  const headers: Record<string, string> = {
    apikey: config.publishableKey,
    Accept: "application/json",
  };
  if (token) headers["Authorization"] = "Bearer " + token;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return f(config.supabase + path, {
    method,
    headers,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

export const rpc = (
  config: FoundationConfig,
  f: Fetcher,
  token: string,
  fn: "omni_g1" | "omni_chat" | "omni_project" | "omni_mission",
  operation: string,
  payload: unknown,
) => upstream(config, f, "/rest/v1/rpc/" + fn, token, { operation, payload });

/** One translation from a database refusal to what the browser is told. */
export function rpcFailure(status: number): Response {
  const [code, error] =
    status === 400
      ? [400, "request-failed"]
      : status === 401
        ? [401, "unauthorized"]
        : status === 403
          ? [403, "permission-denied"]
          : status === 409
            ? [409, "conflict"]
            : status === 429
              ? [429, "limit-reached"]
              : [503, "storage-unavailable"];
  // A refused identity means this is no longer an assured owner session: drop the cookie.
  const headers: HeadersInit = code === 401 || code === 403 ? { "Set-Cookie": cookie("", 0) } : {};
  return json(code as number, { error }, headers);
}
