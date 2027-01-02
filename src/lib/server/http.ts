// Server-only HTTP primitives shared by every API handler.
export type Env = Record<string, unknown>;
export type Fetcher = typeof fetch;

const BODY_LIMIT = 100_000;
export const NO_STORE = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
};

export const get = (env: Env, key: string) =>
  typeof env[key] === "string" ? (env[key] as string) : "";

export function json(status: number, value: unknown, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { ...NO_STORE, "Content-Type": "application/json", ...headers },
  });
}

export function redirect(location: string, headers: HeadersInit = {}) {
  return new Response(null, {
    status: 303,
    headers: { ...NO_STORE, Location: location, ...headers },
  });
}

export async function readBody(request: Request): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("body");
  if (Number(request.headers.get("Content-Length") ?? 0) > BODY_LIMIT) throw new Error("size");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > BODY_LIMIT) {
        await reader.cancel();
        throw new Error("size");
      }
      chunks.push(part.value);
    }
    const joined = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      joined.set(chunk, offset);
      offset += chunk.length;
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(joined);
  } finally {
    reader.releaseLock();
  }
}

export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get("Content-Type")?.startsWith("application/json"))
    throw new Error("content-type");
  return JSON.parse(await readBody(request)) as unknown;
}
