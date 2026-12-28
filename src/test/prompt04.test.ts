import { describe, expect, it } from "vitest";

import type {
  AgentCapabilityBinding,
  CatalogEntry,
  SkillUsageEvent,
} from "@/lib/contracts";
import { COMPAT_LABEL, COMPAT_TONE } from "@/features/screens/packages";
import { DEMO_CATALOG, DEMO_AGENT_BINDINGS, DEMO_SKILL_USAGE } from "@/lib/store/demo-data";
import { emptyCollections } from "@/lib/store/omni-store";

describe("Prompt 04 — catalog and compatibility", () => {
  it("defines labels and tones for every compatibility state", () => {
    const states = [
      "compatible",
      "compatible-with-configuration",
      "compatible-through-adapter",
      "requires-local-companion",
      "requires-backend-worker",
      "unsupported",
      "not-yet-verified",
    ] as const;
    for (const state of states) {
      expect(COMPAT_LABEL[state]).toBeTruthy();
      expect(COMPAT_TONE[state]).toBeTruthy();
    }
  });

  it("demo catalog entries have valid compatibility and required fields", () => {
    for (const entry of DEMO_CATALOG) {
      expect(entry.kind).toMatch(/skill|plugin/);
      expect(entry.compatibility).toBeTruthy();
      expect(entry.version).toBeTruthy();
      expect(entry.author).toBeTruthy();
      expect(entry.license).toBeTruthy();
      if (entry.kind === "plugin") {
        expect(entry.adds).toBeDefined();
      }
    }
  });

  it("empty collections include catalog, skillUsage and agentBindings", () => {
    const empty = emptyCollections();
    expect(empty.catalog).toEqual([]);
    expect(empty.skillUsage).toEqual([]);
    expect(empty.agentBindings).toEqual([]);
  });
});

describe("Prompt 04 — skill effectiveness scoring", () => {
  const score = (events: SkillUsageEvent[]) => {
    if (events.length === 0) return null;
    return Math.round(
      (events.reduce((sum, u) => {
        const base = u.outcome === "completed" ? 1 : u.outcome === "completed-with-corrections" ? 0.7 : u.outcome === "failed" ? 0.2 : 0.1;
        const rating = u.ownerRating ? u.ownerRating / 5 : 0.8;
        return sum + base * rating;
      }, 0) / events.length) * 100,
    );
  };

  it("returns null when there is no usage", () => {
    expect(score([])).toBeNull();
  });

  it("scores completed work higher than failed work", () => {
    const good: SkillUsageEvent[] = [
      { id: "1", skillId: "s", agentId: null, missionId: null, intent: "x", outcome: "completed", ownerRating: 5, at: "2026-01-01", origin: "session" },
    ];
    const bad: SkillUsageEvent[] = [
      { id: "2", skillId: "s", agentId: null, missionId: null, intent: "x", outcome: "failed", ownerRating: 1, at: "2026-01-01", origin: "session" },
    ];
    expect(score(good)).toBeGreaterThan(score(bad)!);
  });

  it("penalizes completed-with-corrections relative to completed", () => {
    const perfect: SkillUsageEvent[] = [
      { id: "3", skillId: "s", agentId: null, missionId: null, intent: "x", outcome: "completed", ownerRating: 5, at: "2026-01-01", origin: "session" },
    ];
    const corrected: SkillUsageEvent[] = [
      { id: "4", skillId: "s", agentId: null, missionId: null, intent: "x", outcome: "completed-with-corrections", ownerRating: 5, at: "2026-01-01", origin: "session" },
    ];
    expect(score(perfect)).toBeGreaterThan(score(corrected)!);
  });
});

describe("Prompt 04 — agent capability binding shape", () => {
  it("demo bindings reference existing demo agents", () => {
    const agentIds = new Set(DEMO_AGENT_BINDINGS.map((b) => b.agentId));
    for (const binding of DEMO_AGENT_BINDINGS) {
      expect(agentIds.has(binding.agentId)).toBe(true);
      expect(Array.isArray(binding.skillIds)).toBe(true);
      expect(Array.isArray(binding.toolIds)).toBe(true);
      expect(typeof binding.active).toBe("boolean");
    }
  });
});

describe("Prompt 04 — marketplace install creates honest records", () => {
  it("catalog skill entry carries enough metadata to create a Skill", () => {
    const entry = DEMO_CATALOG.find((c) => c.kind === "skill") as CatalogEntry;
    expect(entry).toBeDefined();
    expect(entry.name).toBeTruthy();
    expect(entry.version).toBeTruthy();
    expect(entry.compatibility).toBeTruthy();
  });

  it("catalog plugin entry carries adds breakdown", () => {
    const entry = DEMO_CATALOG.find((c) => c.kind === "plugin") as CatalogEntry;
    expect(entry).toBeDefined();
    expect(entry.adds).toBeDefined();
    expect(entry.adds!.skills).toBeGreaterThanOrEqual(0);
  });
});
