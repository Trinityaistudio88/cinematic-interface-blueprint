import { describe, expect, it, vi } from "vitest";

import { foundationBoundary } from "@/lib/server/foundation";
import { type LogLine, observe, traceId } from "@/lib/server/telemetry";

import { active, base, claims, env, jwt, reply, req, upstream, user } from "./session-fixtures";

const id = "11111111-1111-4111-8111-111111111111";
const project = { name: "One", summary: "", kind: "general" };

describe("request logging", () => {
  it("joins request and upstream lines by trace without recording secrets", async () => {
    const lines: LogLine[] = [];
    const request = new Request("https://x.test/api/omni/v1/github/file?repo=me/secret-repo", {
      headers: { Cookie: "__Host-omni-access=secret-token" },
    });
    const provider = vi.fn<typeof fetch>(async () => reply({}, 500));
    const res = await observe(
      request,
      async (f) => {
        await f("https://api.github.com/repos/me/secret-repo");
        await f("https://p.supabase.co/rest/v1/rpc/omni_chat");
        return reply({});
      },
      (line) => lines.push(line),
      provider,
    );
    expect(lines.map((l) => [l["event"], l["target"] ?? l["route"], l["level"]])).toEqual([
      ["upstream", "github", "error"],
      ["upstream", "db:omni_chat", "error"],
      ["request", "/api/omni/v1/github/file", "info"],
    ]);
    expect(new Set(lines.map((l) => l["traceId"])).size).toBe(1);
    expect(res.headers.get("X-Request-Id")).toBe(lines[0]!["requestId"]);
    expect(JSON.stringify(lines)).not.toMatch(/secret/);
  });
  it("records an upstream that never answers and a handler that throws", async () => {
    const lines: LogLine[] = [];
    const run = observe(
      new Request("https://x.test/"),
      async (f) => {
        await f("https://model.test/v1/chat/completions");
        return reply({});
      },
      (line) => lines.push(line),
      async () => {
        throw new Error("network");
      },
    );
    await expect(run).rejects.toThrow("network");
    expect(lines.map((l) => l["status"])).toEqual([0, 500]);
  });
  it("continues only a well-formed caller trace", () => {
    const trace = "4bf92f3577b34da6a3ce929d0e0e4736";
    expect(traceId(`00-${trace}-00f067aa0ba902b7-01`)).toBe(trace);
    for (const bad of [null, "junk", `00-${"0".repeat(32)}-00f067aa0ba902b7-01`])
      expect(traceId(bad)).toMatch(/^[0-9a-f]{32}$/);
  });
});

describe("project edit and delete", () => {
  const call = (method: string, body: unknown, f: typeof fetch) =>
    foundationBoundary(req(base + "/projects", jwt(claims()), method, body), env, f);
  const backend = (answer: () => Response) =>
    vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/auth/v1/user")) return reply(user);
      return url.endsWith("/rpc/omni_project") ? answer() : reply(active());
    });

  it("sends an edit through its own database function", async () => {
    const row = { ...project, name: "Two", id, createdAt: "2026-01-01T00:00:00.000Z" };
    const f = backend(() => reply(row));
    const res = await call(
      "PATCH",
      { id, expected: project, data: { ...project, name: "Two" } },
      f,
    );
    expect(await res?.json()).toEqual(row);
  });
  it("reports a project that still holds records as a conflict", async () => {
    expect(
      (
        await call(
          "DELETE",
          { id },
          backend(() => reply({}, 409)),
        )
      )?.status,
    ).toBe(409);
  });
  it("rejects a malformed request before the database", async () => {
    const f = upstream();
    f.mockImplementation(async (input) =>
      reply(String(input).endsWith("/auth/v1/user") ? user : active()),
    );
    expect((await call("DELETE", { id: "nope" }, f))?.status).toBe(400);
    expect(f.mock.calls.some(([u]) => String(u).includes("omni_project"))).toBe(false);
  });
});
