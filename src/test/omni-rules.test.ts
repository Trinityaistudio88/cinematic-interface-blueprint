import { describe, expect, it } from "vitest";

import { connectionStatus } from "@/lib/contracts";
import { inferMode, resolveSlashCommand, SLASH_COMMANDS } from "@/lib/registry/commands";
import { fieldsForProtocol, getTemplate } from "@/lib/registry/connectors";
import { ALL_SECTIONS } from "@/lib/registry/environments";
import { parseClaudeConfig, parseSkillMarkdown } from "@/lib/skills/parse";

describe("truthful status", () => {
  it("never reports a connection as verified live without a successful verification", () => {
    expect(connectionStatus({ origin: "session", verification: null })).toBe("integration-pending");
    expect(
      connectionStatus({
        origin: "session",
        verification: { ok: false, verifiedAt: "2026-01-01T00:00:00Z" },
      }),
    ).toBe("failed-verification");
    expect(
      connectionStatus({
        origin: "session",
        verification: { ok: true, verifiedAt: "2026-01-01T00:00:00Z" },
      }),
    ).toBe("verified-live");
  });

  it("always reports demo records as a demo preview, even with a verification attached", () => {
    expect(
      connectionStatus({
        origin: "demo",
        verification: { ok: true, verifiedAt: "2026-01-01T00:00:00Z" },
      }),
    ).toBe("demo-preview");
  });

  it("marks no screen as verified live in the registry", () => {
    expect(ALL_SECTIONS.filter((section) => section.status === "verified-live")).toEqual([]);
  });
});

describe("slash commands resolve to registered capabilities", () => {
  it("resolves every listed command", () => {
    for (const entry of SLASH_COMMANDS) {
      expect(resolveSlashCommand(`${entry.command} do something`)?.id).toBe(entry.capabilityId);
    }
  });

  it("does not resolve unknown commands or plain text", () => {
    expect(resolveSlashCommand("/unknown")).toBeUndefined();
    expect(resolveSlashCommand("build a site")).toBeUndefined();
  });

  it("lets a slash command decide the mode when the selector is on Auto", () => {
    expect(inferMode("/browser open the dashboard")).toBe("browser");
    expect(inferMode("what is a webhook?")).toBe("ask");
  });
});

describe("connection wizard asks only for what the protocol needs", () => {
  it("prepares RelayModels as an OpenAI-compatible provider at its base URL", () => {
    const relay = getTemplate("relaymodels");
    expect(relay?.protocol).toBe("openai-compatible");
    expect(relay?.baseUrl).toBe("https://api.relaymodels.com/v1");
  });

  it("asks model providers for model discovery and a budget, not tool discovery", () => {
    const fields = fieldsForProtocol("openai-compatible");
    expect(fields).toEqual(
      expect.arrayContaining(["baseUrl", "credential", "modelDiscovery", "budget"]),
    );
    expect(fields).not.toContain("toolDiscovery");
  });

  it("asks MCP servers for tool discovery, not model discovery", () => {
    expect(fieldsForProtocol("mcp-remote")).toContain("toolDiscovery");
    expect(fieldsForProtocol("mcp-remote")).not.toContain("modelDiscovery");
    expect(fieldsForProtocol("mcp-stdio")).toContain("command");
    expect(fieldsForProtocol("mcp-stdio")).not.toContain("baseUrl");
  });
});

describe("imported packages are inspected, never trusted", () => {
  it("reads skill frontmatter and flags executable scripts", () => {
    const skill = parseSkillMarkdown(
      "---\nname: deploy\ndescription: Deploys\nallowed-tools: Bash, Read\n---\n\nRun scripts/deploy.sh",
    );
    expect(skill.name).toBe("deploy");
    expect(skill.requiredTools).toEqual(["Bash", "Read"]);
    expect(skill.hasScripts).toBe(true);
  });

  it("drops environment variable values from an imported Claude configuration", () => {
    const servers = parseClaudeConfig(
      JSON.stringify({
        mcpServers: {
          github: {
            command: "npx",
            args: ["server", "--token=abc123"],
            env: { GITHUB_TOKEN: "ghp_secret" },
          },
          linear: { url: "https://mcp.linear.app/mcp" },
        },
      }),
    );
    expect(JSON.stringify(servers)).not.toContain("ghp_secret");
    expect(JSON.stringify(servers)).not.toContain("abc123");
    expect(servers[0]?.envNames).toEqual(["GITHUB_TOKEN"]);
    expect(servers.map((server) => server.kind)).toEqual(["local", "remote"]);
  });
});
