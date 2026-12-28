import { describe, expect, it } from "vitest";

import { environments } from "@/lib/registry/environments";
import { CUSTOM_SCREENS } from "@/features/screens";

describe("Prompt 05 — Omni Developer", () => {
  const developer = environments.find((e) => e.id === "developer");

  it("has 28 sections", () => {
    expect(developer?.sections).toHaveLength(28);
  });

  it("has 20 custom screens", () => {
    const customViews = developer?.sections.filter((s) => s.view.type === "custom");
    expect(customViews).toHaveLength(20);
  });

  it("all custom views have registered screens", () => {
    const customViews = developer?.sections.filter((s) => s.view.type === "custom");
    for (const section of customViews ?? []) {
      if (section.view.type === "custom") {
        expect(CUSTOM_SCREENS[section.view.key]).toBeDefined();
      }
    }
  });

  it("has correct primary sections", () => {
    expect(developer?.primarySections).toEqual([
      "index",
      "repositories",
      "pull-requests",
      "terminal",
      "deployments",
    ]);
  });

  it("includes all expected custom screens", () => {
    const expectedKeys = [
      "workbench",
      "developer-overview",
      "coding-studio",
      "dev-missions",
      "code-review",
      "testing-lab",
      "bug-intelligence",
      "deployments",
      "dev-environments",
      "software-factory",
      "architecture-explorer",
      "terminal-sessions",
      "execution-environments",
      "recovery-center",
      "commercial-readiness",
      "development-activity",
      "development-memory",
      "dependencies",
      "developer-documentation",
      "infrastructure-connections",
      "developer-settings",
    ];
    for (const key of expectedKeys) {
      expect(CUSTOM_SCREENS[key]).toBeDefined();
    }
  });
});
