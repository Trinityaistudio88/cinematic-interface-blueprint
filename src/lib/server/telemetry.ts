/**
 * One structured line per request and per upstream call, joined by a trace id.
 * Latency, throughput and error rate are queried from these lines: counters held in
 * memory would be lost and split across short-lived server isolates.
 * Never records query strings, bodies, headers, tokens or error messages.
 */
import type { Fetcher } from "./http";

export type LogLine = Record<string, string | number>;
export type LogSink = (line: LogLine) => void;

const consoleSink: LogSink = (line) => console.log(JSON.stringify(line));
const hex = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

/** Continues a caller's W3C trace when it is well formed; otherwise starts one. */
export function traceId(header: string | null): string {
  const match = /^00-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/.exec(header ?? "");
  return match && !/^0+$/.test(match[1]!) ? match[1]! : hex(16);
}

/** Only fixed route names are logged; anything unexpected is grouped. */
function routeName(path: string): string {
  if (path.startsWith("/api/omni/v1/") && /^[a-z0-9/_-]{1,80}$/.test(path)) return path;
  return path.startsWith("/api/") || path.startsWith("/_serverFn") ? "other-api" : "page";
}

function target(input: Parameters<Fetcher>[0]): string {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.hostname === "api.github.com") return "github";
  const rpc = /^\/rest\/v1\/rpc\/([a-z0-9_]+)$/.exec(url.pathname);
  if (rpc) return "db:" + rpc[1];
  return url.pathname.startsWith("/auth/v1/") ? "auth" : "model";
}

type Emit = (event: string, fields: LogLine, status: number) => void;

function emitter(trace: string, requestId: string, sink: LogSink): Emit {
  return (event, fields, status) =>
    sink({
      level: status === 0 || status >= 500 ? "error" : status >= 400 ? "warn" : "info",
      event,
      traceId: trace,
      requestId,
      ...fields,
      status,
    });
}

function watched(emit: Emit, base: Fetcher): Fetcher {
  return async (input, init) => {
    const from = Date.now();
    let status = 0;
    try {
      const response = await base(input, init);
      status = response.status;
      return response;
    } finally {
      // Duration is time to response headers; a model reply keeps streaming afterwards.
      emit("upstream", { target: target(input), durationMs: Date.now() - from }, status);
    }
  };
}

/** For background work, which has no incoming request. */
export async function traced(
  event: string,
  run: (fetcher: Fetcher) => Promise<void>,
  sink: LogSink = consoleSink,
  base: Fetcher = fetch,
): Promise<void> {
  const emit = emitter(hex(16), hex(8), sink);
  const started = Date.now();
  let status = 500;
  try {
    await run(watched(emit, base));
    status = 200;
  } finally {
    emit(event, { durationMs: Date.now() - started }, status);
  }
}

export async function observe(
  request: Request,
  run: (fetcher: Fetcher) => Promise<Response>,
  sink: LogSink = consoleSink,
  base: Fetcher = fetch,
): Promise<Response> {
  const requestId = hex(8);
  const started = Date.now();
  const emit = emitter(traceId(request.headers.get("traceparent")), requestId, sink);
  const fields = () => ({
    route: routeName(new URL(request.url).pathname),
    method: request.method,
    durationMs: Date.now() - started,
  });
  try {
    const response = await run(watched(emit, base));
    emit("request", fields(), response.status);
    const headers = new Headers(response.headers);
    headers.set("X-Request-Id", requestId);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (error) {
    emit("request", fields(), 500);
    throw error;
  }
}
