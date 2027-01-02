import { describe, expect, it } from "vitest";

import type { Connection } from "@/lib/contracts";
import { getTemplate } from "@/lib/registry/connectors";
import { ALL_SECTIONS, ENVIRONMENTS, PRIMARY_SECTIONS } from "@/lib/registry/environments";
import { capabilityTier, checksFor, routeCandidates } from "@/lib/registry/gateway";
import { isScriptPath } from "@/lib/skills/archive";
import { parseGitHubUrl, rawSkillUrl } from "@/lib/skills/github";

const make = (id: string, patch: Partial<Connection> = {}): Connection => ({
  id,
  name: id,
  templateId: null,
  protocol: "openai-compatible",
  baseUrl: "https://example.com/v1",
  authMethod: "api-key",
  credentialRef: null,
  requestedCapabilities: [],
  verifiedCapabilities: [],
  scopes: [],
  timeoutMs: 60000,
  retries: 2,
  monthlyBudgetUsd: null,
  discoverModels: true,
  discoverTools: false,
  notes: "",
  origin: "session",
  verification: null,
  createdAt: "2026-01-01T00:00:00Z",
  ...patch,
});
const verified = { ok: true, verifiedAt: "2026-01-01T00:00:00Z" };

describe("gateway routing", () => {
  it("sends requests only to providers that are verified live", () => {
    const list = [
      make("draft"),
      make("failed", { verification: { ...verified, ok: false } }),
      make("live", { verification: verified }),
    ];
    expect(routeCandidates(list, []).map((item) => item.id)).toEqual(["live"]);
  });

  it("never routes to a paused, demo or non-AI connection", () => {
    const list = [
      make("paused", { verification: verified, paused: true }),
      make("demo", { verification: verified, origin: "demo" }),
      make("mcp", { verification: verified, protocol: "mcp-remote" }),
    ];
    expect(routeCandidates(list, [])).toEqual([]);
  });

  it("tries providers in the owner's order", () => {
    const list = [
      make("a", { verification: verified }),
      make("b", { verification: verified }),
      make("c", { verification: verified }),
    ];
    expect(routeCandidates(list, ["c", "a"]).map((item) => item.id)).toEqual(["c", "a", "b"]);
  });
});

describe("capability evidence", () => {
  it("reports the strongest evidence and never 'verified' without a real verification", () => {
    const connection = make("x", {
      requestedCapabilities: ["vision"],
      detectedCapabilities: ["text"],
      verifiedCapabilities: ["coding"],
    });
    expect(capabilityTier(connection, ["tool-calling"], "tool-calling")).toBe("claimed");
    expect(capabilityTier(connection, [], "vision")).toBe("requested");
    expect(capabilityTier(connection, ["text"], "text")).toBe("detected");
    expect(capabilityTier(connection, [], "coding")).toBe("verified");
    expect(capabilityTier(connection, [], "embeddings")).toBeNull();
  });
});

describe("verification checks", () => {
  it("offers model checks for AI providers and tool checks for MCP servers", () => {
    const ai = checksFor({ protocol: "openai-compatible", authMethod: "api-key" }).map(
      (check) => check.id,
    );
    expect(ai).toEqual([
      "reach",
      "auth",
      "models",
      "streaming",
      "tool-calling",
      "structured-output",
      "vision",
    ]);
    const mcp = checksFor({ protocol: "mcp-remote", authMethod: "none" }).map((check) => check.id);
    expect(mcp).toEqual(["reach", "tools", "resources"]);
  });
});

describe("provider templates", () => {
  it("includes the providers the owner named", () => {
    for (const id of [
      "relaymodels",
      "openrouter",
      "gemini",
      "neokens",
      "omniroute",
      "ollama",
      "elevenlabs",
      "heygen",
      "kling",
      "runway",
      "veo",
      "luma",
      "fal",
      "replicate",
      "muse",
    ]) {
      expect(getTemplate(id), id).toBeDefined();
    }
  });
});

describe("navigation", () => {
  it("keeps every screen reachable and at most six in an environment's main row", () => {
    for (const environment of ENVIRONMENTS) {
      const ids = environment.sections.map((section) => section.id);
      const primary = PRIMARY_SECTIONS[environment.id];
      expect(primary.length).toBeLessThanOrEqual(6);
      for (const id of primary) expect(ids).toContain(id);
    }
    expect(ALL_SECTIONS.find((section) => section.featureId === "CTL-015")?.id).toBe("gateway");
  });
});

describe("skill imports", () => {
  it("reads GitHub repository and folder links", () => {
    expect(rawSkillUrl(parseGitHubUrl("https://github.com/acme/skills")!)).toBe(
      "https://raw.githubusercontent.com/acme/skills/HEAD/SKILL.md",
    );
    expect(
      rawSkillUrl(parseGitHubUrl("https://github.com/acme/skills/tree/main/brand/voice")!),
    ).toBe("https://raw.githubusercontent.com/acme/skills/main/brand/voice/SKILL.md");
    expect(parseGitHubUrl("https://example.com/acme/skills")).toBeNull();
  });

  it("flags script files inside a package", () => {
    expect(isScriptPath("skill/scripts/run.txt")).toBe(true);
    expect(isScriptPath("install.sh")).toBe(true);
    expect(isScriptPath("SKILL.md")).toBe(false);
  });
});
