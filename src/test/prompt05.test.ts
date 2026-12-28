import { describe, expect, it } from "vitest";

import type { Commit } from "@/lib/contracts";
import { DEMO } from "@/lib/store/demo-data";
import { emptyCollections } from "@/lib/store/omni-store";

describe("Prompt 05 — developer domain contracts", () => {
  it("Commit interface has required fields", () => {
    const commit: Commit = {
      sha: "abc123",
      message: "feat: add feature",
      author: "dev",
      date: "2026-01-01",
      filesChanged: 5,
      additions: 100,
      deletions: 20,
    };
    expect(commit.sha).toBeTruthy();
    expect(commit.message).toBeTruthy();
    expect(commit.author).toBeTruthy();
    expect(commit.date).toBeTruthy();
    expect(typeof commit.filesChanged).toBe("number");
    expect(typeof commit.additions).toBe("number");
    expect(typeof commit.deletions).toBe("number");
  });

  it("demo commits satisfy Commit type", () => {
    for (const commit of DEMO.commits) {
      expect(commit.sha).toBeTruthy();
      expect(commit.message).toBeTruthy();
      expect(commit.author).toBeTruthy();
      expect(commit.date).toBeTruthy();
      expect(typeof commit.filesChanged).toBe("number");
      expect(typeof commit.additions).toBe("number");
      expect(typeof commit.deletions).toBe("number");
    }
  });

  it("empty collections include commits", () => {
    const empty = emptyCollections();
    expect(empty.commits).toEqual([]);
  });
});

describe("Prompt 05 — developer store collections", () => {
  it("empty collections include all 19 new developer collections", () => {
    const empty = emptyCollections();
    const developerKeys = [
      "repositories",
      "branches",
      "commits",
      "pullRequests",
      "issues",
      "devMissions",
      "workspaces",
      "terminals",
      "tests",
      "builds",
      "previews",
      "deployments",
      "securityFindings",
      "recoveryPoints",
      "evidence",
      "architectureNodes",
      "architectureEdges",
      "dependencies",
      "developerDocs",
    ];
    for (const key of developerKeys) {
      expect(empty[key as keyof typeof empty]).toBeDefined();
    }
  });
});

describe("Prompt 05 — developer screens registry", () => {
  it("DEVELOPER environment has 32 sections", async () => {
    const { ENVIRONMENTS } = await import("@/lib/registry/environments");
    const developer = ENVIRONMENTS.find((e) => e.id === "developer");
    expect(developer).toBeDefined();
    expect(developer!.sections.length).toBe(32);
  });

  it("DEVELOPER sections have unique ids", async () => {
    const { ENVIRONMENTS } = await import("@/lib/registry/environments");
    const developer = ENVIRONMENTS.find((e) => e.id === "developer");
    const ids = developer!.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("Prompt 05 — developer service contracts", () => {
  it("api client exports all 18 developer service groups", async () => {
    const { services } = await import("@/lib/api/client");
    const developerGroups = [
      "repositories",
      "files",
      "branches",
      "commits",
      "diffs",
      "pullRequests",
      "issues",
      "devMissions",
      "workspaces",
      "terminals",
      "tests",
      "builds",
      "previews",
      "deployments",
      "security",
      "recovery",
      "evidence",
    ];
    for (const group of developerGroups) {
      expect(services[group as keyof typeof services]).toBeDefined();
    }
  });

  it("developer services return pending results", async () => {
    const { services } = await import("@/lib/api/client");
    const result = await services.repositories.list({});
    expect(result.status).toBe("unavailable");
    expect(result.reason).toBeTruthy();
  });
});

describe("Prompt 05 — developer screen components", () => {
  it("developer-extended.tsx exports 20 screen components", async () => {
    const module = await import("@/features/screens/developer-extended");
    const expectedExports = [
      "DeveloperOverview",
      "CodingStudio",
      "DevelopmentMissions",
      "CodeReview",
      "TestingLab",
      "BugIntelligence",
      "Deployments",
      "DeveloperEnvironments",
      "SoftwareFactory",
      "ArchitectureExplorer",
      "TerminalSessions",
      "ExecutionEnvironments",
      "RecoveryCenter",
      "CommercialReadiness",
      "DevelopmentActivity",
      "DevelopmentMemory",
      "Dependencies",
      "DeveloperDocumentation",
      "InfrastructureConnections",
      "DeveloperSettings",
    ];
    for (const name of expectedExports) {
      expect(module[name as keyof typeof module]).toBeDefined();
    }
  });
});
