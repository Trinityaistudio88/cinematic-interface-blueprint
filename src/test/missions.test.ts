import { describe, expect, it, vi } from "vitest";

import { foundationBoundary } from "@/lib/server/foundation";
import { readRunnerConfig, runPending } from "@/lib/server/mission-runner";
import { runTool, toolSpecs } from "@/lib/server/mission-tools";

import { active, base, claims, env, jwt, reply, req, user } from "./session-fixtures";

const id = "11111111-1111-4111-8111-111111111111";
const runnerEnv = {
  OMNI_SUPABASE_URL: "https://sample.supabase.co",
  OMNI_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic",
  OMNI_WORKER_KEY: "k".repeat(43),
  OMNI_AI_BASE_URL: "https://ai.example.test/v1",
  OMNI_AI_API_KEY: "synthetic-ai-key",
  OMNI_AI_MODEL: "m",
  OMNI_GITHUB_TOKEN: "synthetic-github-token",
};
const job = { id, lease: id, goal: "Summarise", messages: [], memory: [] };
const call = (name: string, args = "{}") => ({
  id: "c1",
  type: "function" as const,
  function: { name, arguments: args },
});
const says = (message: object) => reply({ choices: [{ message }], usage: { total_tokens: 50 } });

function world(model: (turn: number) => Response, over: Record<string, () => Response> = {}) {
  let claimed = false;
  let turns = 0;
  const ops: Array<{ operation: string; payload: Record<string, unknown> }> = [];
  const f = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    if (url.startsWith("https://api.github.com")) return reply([]);
    if (url.includes("ai.example")) return model(turns++);
    const body = JSON.parse(String(init?.body));
    ops.push(body);
    const custom = over[body.operation as string];
    if (custom) return custom();
    if (body.operation === "claim") {
      const next = claimed ? null : job;
      claimed = true;
      return reply(next);
    }
    if (body.operation === "reserve") return reply({ turnId: id });
    if (body.operation === "save")
      return reply({ status: body.payload.result === null ? "running" : "done" });
    return reply({ saved: true });
  });
  const saves = () => ops.filter((o) => o.operation === "save").map((o) => o.payload);
  const fails = () => ops.filter((o) => o.operation === "fail").map((o) => o.payload);
  return { f, ops, saves, fails };
}

describe("mission runner", () => {
  it("reads with a tool, saves call and result together, then delivers the draft", async () => {
    const w = world((turn) =>
      says(turn === 0 ? { tool_calls: [call("list_repositories")] } : { content: "Draft" }),
    );
    await runPending(runnerEnv, w.f);
    expect(w.saves()).toHaveLength(2);
    expect((w.saves()[0]!["messages"] as Array<{ role: string }>).map((m) => m.role)).toEqual([
      "assistant",
      "tool",
    ]);
    expect(w.saves()[1]).toMatchObject({ result: "Draft", tokens: 50 });
  });
  it("forces an answer on the last permitted call", async () => {
    const bodies: string[] = [];
    const w = world(() => says({ content: "x", tool_calls: [call("list_repositories")] }));
    const spy: typeof fetch = async (input, init) => {
      if (String(input).includes("ai.example")) bodies.push(String(init?.body));
      return w.f(input, init);
    };
    await runPending(runnerEnv, spy);
    expect(bodies).toHaveLength(10);
    expect(bodies[9]).not.toContain('"tools"');
    expect(w.saves().at(-1)).toMatchObject({ result: "x" });
  });
  it("releases the reservation and waits when the provider fails", async () => {
    const w = world(() => reply({}, 500));
    await runPending(runnerEnv, w.f);
    expect(w.fails()).toEqual([expect.objectContaining({ turnId: id, retry: true })]);
    expect(w.ops.filter((o) => o.operation === "claim")).toHaveLength(1);
  });
  it("stops at the budget or a cancel without calling the model", async () => {
    for (const reserve of [() => reply({}, 429), () => reply({ turnId: null })]) {
      const model = vi.fn(() => says({ content: "no" }));
      await runPending(runnerEnv, world(model, { reserve }).f);
      expect(model).not.toHaveBeenCalled();
    }
  });
  it("refuses a weak or missing configuration", async () => {
    expect(readRunnerConfig(runnerEnv)).not.toBeNull();
    expect(readRunnerConfig({ ...runnerEnv, OMNI_WORKER_KEY: "short" })).toBeNull();
    await expect(runPending({}, vi.fn<typeof fetch>())).rejects.toThrow("not-configured");
  });
});

describe("mission tools", () => {
  it("offers nothing without a token and never leaves GitHub's read paths", async () => {
    expect(toolSpecs({})).toEqual([]);
    const f = vi.fn<typeof fetch>();
    expect(await runTool(call("delete_repository"), runnerEnv, f)).toBe("Unknown tool.");
    expect(await runTool(call("constructor"), runnerEnv, f)).toBe("Unknown tool.");
    expect(await runTool(call("read_file", "nope"), runnerEnv, f)).toContain("not valid JSON");
    const escaped = call("read_file", '{"repo":"a/b","path":"../../user"}');
    expect(await runTool(escaped, runnerEnv, f)).toContain("failed");
    expect(f).not.toHaveBeenCalled();
  });
});

describe("mission routes", () => {
  const backend = () =>
    vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/auth/v1/user")) return reply(user);
      return url.endsWith("/rpc/omni_mission") ? reply({ saved: true }) : reply(active());
    });
  const go = (method: string, body: unknown, f: typeof fetch) =>
    foundationBoundary(req(base + "/missions", jwt(claims()), method, body), env, f);

  it("creates and cancels as the owner, and rejects bad input first", async () => {
    const f = backend();
    const input = { id, projectId: null, title: "T", goal: "G" };
    expect((await go("POST", input, f))?.status).toBe(200);
    expect((await go("PATCH", { id }, f))?.status).toBe(200);
    expect((await go("POST", { ...input, goal: "" }, f))?.status).toBe(400);
    const operations = f.mock.calls
      .filter(([u]) => String(u).endsWith("omni_mission"))
      .map(([, i]) => JSON.parse(String(i?.body)).operation);
    expect(operations).toEqual(["create", "cancel"]);
  });
});
