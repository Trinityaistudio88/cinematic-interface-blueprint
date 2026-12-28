import { describe, expect, it } from "vitest";
import { PACKAGE_COMPATIBILITY, type SkillUsageEvent } from "@/lib/contracts";
import { services } from "@/lib/api/client";
import { parsePluginManifest, parseSkillMarkdown } from "@/lib/skills/parse";
import { scoreSkillUsage } from "@/lib/skills/evaluate";
import { DEMO } from "@/lib/store/demo-data";
import { getOmniState } from "@/lib/store/omni-store";

const event = (outcome: SkillUsageEvent["outcome"], ownerRating = 5): SkillUsageEvent => ({
  id: "test-event",
  skillId: "test-skill",
  agentId: null,
  missionId: null,
  intent: "test",
  outcome,
  ownerRating,
  at: "2026-01-01",
  origin: "session",
});
describe("Prompt 04 — extension contracts and evidence", () => {
  it("defines explicit compatibility including unverified packages", () => {
    expect(PACKAGE_COMPATIBILITY).toHaveLength(7);
    expect(PACKAGE_COMPATIBILITY).toContain("not-yet-verified");
  });
  it("never claims a live marketplace or install without backend", async () => {
    expect(await services.packages.searchCatalog("skill")).toMatchObject({
      ok: false,
      reason: "backend-required",
    });
    expect(await services.packages.installFromCatalog("test")).toMatchObject({ ok: false });
    expect(await services.packages.activate("test")).toMatchObject({ ok: false });
  });
  it("recognizes executable skill and plugin components", () => {
    expect(parseSkillMarkdown("# Test\n\nRun scripts/test.sh").hasScripts).toBe(true);
    expect(
      parsePluginManifest('{"name":"test","hooks":{"hook":{"command":"test"}}}').hasScripts,
    ).toBe(true);
    expect(() => parsePluginManifest("[]")).toThrow();
  });
  it("keeps demo records separate and off by default", () => {
    expect(getOmniState().prefs.demo).toBe(false);
    expect(getOmniState().session.skills).toEqual([]);
    expect(DEMO.skills.every((skill) => skill.origin === "demo")).toBe(true);
  });
  it("references actual demo skills for demo agents", () => {
    const ids = new Set(DEMO.skills.map((skill) => skill.id));
    for (const agent of DEMO.agents)
      for (const skill of agent.skills) expect(ids.has(skill)).toBe(true);
  });
  it("returns no score without observed records or with only demo usage", () => {
    expect(scoreSkillUsage([])).toBeNull();
    expect(scoreSkillUsage([{ ...event("completed"), origin: "demo" }])).toBeNull();
  });
  it("distinguishes successful, corrected, and failed work", () => {
    expect(scoreSkillUsage([event("completed")])).toBeGreaterThan(
      scoreSkillUsage([event("completed-with-corrections")])!,
    );
    expect(scoreSkillUsage([event("completed-with-corrections")])).toBeGreaterThan(
      scoreSkillUsage([event("failed")])!,
    );
  });
  it("does not allow invalid ratings to exceed the score range", () => {
    expect(scoreSkillUsage([event("completed", 100)])).toBe(100);
  });
});
