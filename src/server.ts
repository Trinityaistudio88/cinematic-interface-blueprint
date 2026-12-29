import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { foundationBoundary } from "./lib/server/foundation";
import { renderErrorPage } from "./lib/error-page";
import { securityHeaders } from "./lib/server/security-headers";
import { observe } from "./lib/server/telemetry";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntry: ServerEntry | undefined;

// Cache the loaded module, not the pending import: on Workers a promise shared across
// requests never settles if the request that created it is cancelled.
async function getServerEntry(): Promise<ServerEntry> {
  if (serverEntry) return serverEntry;
  const m = await import("@tanstack/react-start/server-entry");
  serverEntry = (m.default ?? m) as ServerEntry;
  return serverEntry;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
async function handle(
  request: Request,
  env: unknown,
  ctx: unknown,
  fetcher: typeof fetch,
): Promise<Response> {
  try {
    const runtime = typeof process !== "undefined" ? process.env : {};
    const settings: Record<string, unknown> = {
      ...runtime,
      ...(typeof env === "object" && env !== null ? env : {}),
    };
    const boundary = await foundationBoundary(request, settings, fetcher);
    if (boundary) return boundary;
    const handler = await getServerEntry();
    const response = await handler.fetch(request, env, ctx);
    const normalized = await normalizeCatastrophicSsrResponse(response);
    if (normalized.headers.get("content-type")?.includes("text/html")) {
      const headers = new Headers(normalized.headers);
      headers.set("Cache-Control", "private, no-store");
      for (const [name, value] of Object.entries(securityHeaders(settings)))
        headers.set(name, value);
      return new Response(normalized.body, { status: normalized.status, headers });
    }
    return normalized;
  } catch (error) {
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  fetch: (request: Request, env: unknown, ctx: unknown) =>
    observe(request, (fetcher) => handle(request, env, ctx, fetcher)),
};
