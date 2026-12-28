import { describe, expect, it } from "vitest";
import {
  ENVIRONMENTS,
  PRIMARY_SECTIONS,
  ALL_SECTIONS,
  getSection,
} from "@/lib/registry/environments";
import { CUSTOM_SCREENS } from "@/features/screens";
import { REQUIREMENTS } from "@/lib/registry/requirements";
import { services } from "@/lib/api/client";

describe("Developer registry and honest backend contracts", () => {
  it("preserves original developer route IDs from Prompt 03", () => {
    const stable = [
      "index",
      "repositories",
      "pull-requests",
      "issues",
      "terminal",
      "builds",
      "preview",
      "deployments",
      "environments",
      "instructions",
      "history",
    ];
    expect(
      ENVIRONMENTS.find((e) => e.id === "developer")
        ?.sections.slice(0, stable.length)
        .map((s) => s.id),
    ).toEqual(stable);
  });
  it("has no duplicate route paths or feature IDs", () => {
    expect(new Set(ALL_SECTIONS.map((s) => s.featureId)).size).toBe(ALL_SECTIONS.length);
    expect(new Set(ALL_SECTIONS.map((s) => s.env + "/" + s.id)).size).toBe(ALL_SECTIONS.length);
  });
  it("resolves every custom screen and requirement across all environments", () => {
    for (const section of ALL_SECTIONS) {
      if (section.view.type === "custom")
        expect(CUSTOM_SCREENS[section.view.key], section.featureId).toBeDefined();
      for (const requirement of section.requires)
        expect(REQUIREMENTS[requirement], section.featureId).toBeDefined();
    }
  });
  it("maintains valid primary navigation", () => {
    for (const env of ENVIRONMENTS) {
      expect(PRIMARY_SECTIONS[env.id].length).toBeLessThanOrEqual(6);
      for (const id of PRIMARY_SECTIONS[env.id]) expect(getSection(env.id, id)).toBeDefined();
    }
  });
  it("does not simulate developer execution", async () => {
    const results = await Promise.all([
      services.repositories.list(),
      services.devMissions.list(),
      services.tests.run({ repoId: "test", branch: "main" }),
      services.deployments.list(),
      services.recovery.list(),
    ]);
    expect(results.every((result) => !result.ok && result.reason === "backend-required")).toBe(
      true,
    );
  });
});
