// Server-only, read-only GitHub adapter. Only GET requests leave this module.
import { z } from "zod";

import { type Env, type Fetcher, get, json } from "./http";

const API = "https://api.github.com";
const FILE_LIMIT = 500_000;
const name = z
  .string()
  .regex(/^[A-Za-z0-9_.-]{1,100}$/)
  .refine((v) => v !== "." && v !== "..");
const filePath = z
  .string()
  .max(1000)
  .refine((v) => v === "" || v.split("/").every((s) => s !== "" && s !== "." && s !== ".."));

const repo = z.object({
  full_name: z.string(),
  default_branch: z.string(),
  private: z.boolean(),
  language: z.string().nullable(),
  pushed_at: z.string().nullable(),
});
const thread = z.object({
  number: z.number(),
  title: z.string(),
  repository_url: z.string(),
  user: z.object({ login: z.string() }).nullable(),
  state: z.string(),
  draft: z.boolean().optional(),
  labels: z.array(z.object({ name: z.string() })),
  assignee: z.object({ login: z.string() }).nullable(),
  updated_at: z.string(),
});
const entry = z.object({ name: z.string(), path: z.string(), type: z.string() });
const file = z.object({
  type: z.literal("file"),
  path: z.string(),
  size: z.number(),
  encoding: z.literal("base64"),
  content: z.string(),
});

class Upstream extends Error {
  constructor(readonly status: number) {
    super("github");
  }
}

export async function githubRoute(
  resource: string,
  request: Request,
  env: Env,
  f: Fetcher,
): Promise<Response> {
  if (request.method !== "GET") return json(405, { error: "method" });
  const token = get(env, "OMNI_GITHUB_TOKEN");
  if (resource === "/github/status") return json(200, { configured: token !== "" });
  if (!token) return json(503, { error: "not-configured" });
  const call = async (path: string): Promise<unknown> => {
    const res = await f(API + path, {
      method: "GET",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "trinity-omni",
      },
    });
    if (!res.ok) throw new Upstream(res.status);
    return res.json();
  };
  const url = new URL(request.url);
  try {
    if (resource === "/github/repos") {
      const rows = z.array(repo).parse(await call("/user/repos?sort=pushed&per_page=100"));
      return json(
        200,
        rows.map((r) => ({
          fullName: r.full_name,
          defaultBranch: r.default_branch,
          isPrivate: r.private,
          language: r.language ?? "",
          pushedAt: r.pushed_at,
        })),
      );
    }
    if (resource === "/github/pulls" || resource === "/github/issues") {
      const kind = resource === "/github/pulls" ? "pr" : "issue";
      const q = encodeURIComponent(`is:${kind} is:open archived:false user:@me`);
      const found = z
        .object({ items: z.array(thread) })
        .parse(await call(`/search/issues?q=${q}&sort=updated&per_page=50`));
      return json(
        200,
        found.items.map((t) => ({
          number: t.number,
          title: t.title,
          repository: t.repository_url.replace(`${API}/repos/`, ""),
          author: t.user?.login ?? "",
          state: t.draft ? "draft" : t.state,
          labels: t.labels.map((l) => l.name),
          assignee: t.assignee?.login ?? null,
          updatedAt: t.updated_at,
        })),
      );
    }
    if (resource === "/github/tree" || resource === "/github/file") {
      const [owner, repository, ...rest] = (url.searchParams.get("repo") ?? "").split("/");
      if (rest.length) return json(400, { error: "request-failed" });
      const base = `/repos/${name.parse(owner)}/${name.parse(repository)}/contents`;
      const path = filePath.parse(url.searchParams.get("path") ?? "");
      const target = base + (path ? "/" + path.split("/").map(encodeURIComponent).join("/") : "");
      const data = await call(target);
      if (resource === "/github/tree") {
        const rows = z.array(entry).parse(data);
        return json(
          200,
          rows
            .map((e) => ({
              name: e.name,
              path: e.path,
              kind: e.type === "dir" ? "directory" : "file",
            }))
            .sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)),
        );
      }
      const found = file.parse(data);
      if (found.size > FILE_LIMIT) return json(413, { error: "too-large" });
      const bytes = Uint8Array.from(atob(found.content.replace(/\n/g, "")), (c) => c.charCodeAt(0));
      if (bytes.includes(0)) return json(415, { error: "binary" });
      return json(200, { path: found.path, content: new TextDecoder().decode(bytes) });
    }
    return json(404, { error: "not-found" });
  } catch (error) {
    if (error instanceof z.ZodError) return json(502, { error: "invalid-provider-response" });
    const status = error instanceof Upstream ? error.status : 0;
    // The token problem is the server's, never the owner's session.
    if (status === 404) return json(404, { error: "not-found" });
    if (status === 429 || status === 403) return json(429, { error: "limit-reached" });
    return json(503, { error: "provider-unavailable" });
  }
}
