import type {
  AgentCapabilityBinding,
  CatalogEntry,
  Collections,
  SkillUsageEvent,
} from "@/lib/contracts";

/** Demo data for all collections. Tagged origin: "demo". */
export const DEMO_COLLECTIONS: Partial<Collections> = {
  catalog: [
    {
      id: "cat-1",
      kind: "skill",
      name: "Code Review",
      description: "Automated code review with suggestions",
      version: "1.0.0",
      author: "Trinity",
      license: "MIT",
      compatibility: "compatible",
      requiredTools: ["github"],
      permissions: ["read-code", "write-comments"],
      origin: "demo",
    },
    {
      id: "cat-2",
      kind: "plugin",
      name: "Email Automation",
      description: "Send and manage emails",
      version: "1.0.0",
      author: "Trinity",
      license: "MIT",
      compatibility: "compatible",
      adds: { skills: 2, agents: 1, commands: 3, mcpServers: 0, hooks: 0 },
      permissions: ["send-email", "read-inbox"],
      origin: "demo",
    },
  ],
  agentBindings: [
    {
      id: "bind-1",
      agentId: "agent-1",
      skillIds: ["skill-1"],
      toolIds: ["github"],
      active: true,
      origin: "demo",
    },
  ],
  skillUsage: [
    {
      id: "usage-1",
      skillId: "skill-1",
      agentId: "agent-1",
      missionId: null,
      intent: "Code review",
      outcome: "completed",
      ownerRating: 5,
      at: "2026-01-01T00:00:00Z",
      origin: "demo",
    },
  ],
};

export const DEMO_CATALOG = DEMO_COLLECTIONS.catalog as CatalogEntry[];
export const DEMO_AGENT_BINDINGS = DEMO_COLLECTIONS.agentBindings as AgentCapabilityBinding[];
export const DEMO_SKILL_USAGE = DEMO_COLLECTIONS.skillUsage as SkillUsageEvent[];
