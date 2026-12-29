// Server-only: what a mission may do. Every tool reads; none can change anything.
import { z } from "zod";

import { githubRoute } from "./github";
import { type Env, type Fetcher, get } from "./http";
import type { ToolCall } from "./model";

const RESULT_CHARS = 30_000;
const text = { type: "string" };
const where = z.object({ repo: z.string().max(201), path: z.string().max(1000).default("") });

const tool = (name: string, description: string, properties: Record<string, object>) => ({
  type: "function" as const,
  function: {
    name,
    description,
    parameters: { type: "object", properties, required: Object.keys(properties) },
  },
});

const TOOLS = {
  list_repositories: {
    resource: "/github/repos",
    spec: tool("list_repositories", "List the owner's GitHub repositories.", {}),
  },
  list_directory: {
    resource: "/github/tree",
    spec: tool("list_directory", "List a directory. Use an empty path for the root.", {
      repo: text,
      path: text,
    }),
  },
  read_file: {
    resource: "/github/file",
    spec: tool("read_file", "Read one text file.", { repo: text, path: text }),
  },
};

/** No token means no tools: the model is never offered something that cannot run. */
export const toolSpecs = (env: Env) =>
  get(env, "OMNI_GITHUB_TOKEN") ? Object.values(TOOLS).map((t) => t.spec) : [];

/** Failures are returned to the model as text so it can correct itself. */
export async function runTool(call: ToolCall, env: Env, f: Fetcher): Promise<string> {
  if (!Object.hasOwn(TOOLS, call.function.name)) return "Unknown tool.";
  const { resource } = TOOLS[call.function.name as keyof typeof TOOLS];
  const url = new URL("https://runner.invalid" + resource);
  if (resource !== "/github/repos") {
    let parsed;
    try {
      parsed = where.safeParse(JSON.parse(call.function.arguments));
    } catch {
      return "Arguments were not valid JSON.";
    }
    if (!parsed.success) return "Arguments need repo (owner/name) and path.";
    url.searchParams.set("repo", parsed.data.repo);
    url.searchParams.set("path", parsed.data.path);
  }
  const response = await githubRoute(resource, new Request(url), env, f);
  const body = await response.text();
  return response.ok ? body.slice(0, RESULT_CHARS) : `Request failed (${response.status}).`;
}
