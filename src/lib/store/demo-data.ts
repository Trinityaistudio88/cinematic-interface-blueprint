/**
 * Demonstration content. Shown ONLY while Demo mode is on, and always labeled "Demo".
 * None of this is real data, and none of it is ever reported as live.
 */
import type {
  ActivityEvent,
  Agent,
  Approval,
  Artifact,
  Connection,
  Conversation,
  MemoryRecord,
  Mission,
  ModelEntry,
  Plugin,
  Project,
  Skill,
} from "@/lib/contracts";

const at = (daysAgo: number, hour = 9): string =>
  new Date(Date.UTC(2026, 11, 27 - daysAgo, hour, 0, 0)).toISOString();

const connection = (
  id: string,
  name: string,
  templateId: string,
  protocol: Connection["protocol"],
  baseUrl: string,
): Connection => ({
  id,
  name,
  templateId,
  protocol,
  baseUrl,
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
  origin: "demo",
  verification: null,
  createdAt: at(12),
});

export const EXAMPLE_PROJECTS: Project[] = [
  { id: "example-triapp", name: "TRIAPP", summary: "Example template: a software product with repositories, agents and deployments.", kind: "software", origin: "example", createdAt: at(30) },
  { id: "example-teleshop", name: "TELESHOP", summary: "Example template: a commerce project with catalogue, orders and automations.", kind: "commerce", origin: "example", createdAt: at(30) },
  { id: "example-jarvis", name: "JARVIS", summary: "Example template: a personal assistant with memory, briefings and voice.", kind: "assistant", origin: "example", createdAt: at(30) },
  { id: "example-campaign", name: "Creative campaign", summary: "Example template: a campaign with brief, storyboard, production and publishing.", kind: "creative", origin: "example", createdAt: at(30) },
];

export const DEMO = {
  connections: [
    connection("demo-conn-relay", "RelayModels", "relaymodels", "openai-compatible", "https://api.relaymodels.com/v1"),
    connection("demo-conn-github", "GitHub", "github", "oauth", "https://api.github.com"),
    connection("demo-conn-n8n", "n8n", "n8n", "n8n", "https://n8n.example.com"),
  ] satisfies Connection[],
  models: [
    { id: "demo-model-a", name: "Demo model A", providerName: "RelayModels", connectionId: "demo-conn-relay", requested: ["text", "reasoning", "tool-calling", "coding", "structured-output"], verified: [], origin: "demo" },
    { id: "demo-model-b", name: "Demo model B", providerName: "RelayModels", connectionId: "demo-conn-relay", requested: ["text", "vision", "tool-calling"], verified: [], origin: "demo" },
    { id: "demo-model-c", name: "Demo embedding model", providerName: "RelayModels", connectionId: "demo-conn-relay", requested: ["embeddings"], verified: [], origin: "demo" },
  ] satisfies ModelEntry[],
  projects: [] satisfies Project[],
  agents: [
    { id: "demo-agent-builder", name: "Builder", role: "Implements software changes and opens pull requests.", kind: "internal", modelId: "demo-model-a", skills: ["demo-skill-review"], tools: ["GitHub", "Terminal"], memory: "project", monthlyBudgetUsd: 40, approval: "sensitive-only", origin: "demo", createdAt: at(9) },
    { id: "demo-agent-director", name: "Director", role: "Turns a brief into storyboards, shots and edits.", kind: "internal", modelId: "demo-model-b", skills: ["demo-skill-brand"], tools: ["Media provider"], memory: "project", monthlyBudgetUsd: 60, approval: "always", origin: "demo", createdAt: at(8) },
    { id: "demo-agent-muse", name: "MUSE", role: "External AI employee for creative concepts.", kind: "external", modelId: null, skills: [], tools: [], memory: "none", monthlyBudgetUsd: null, approval: "always", origin: "demo", createdAt: at(6) },
  ] satisfies Agent[],
  missions: [
    { id: "demo-mission-1", title: "Ship checkout summary", objective: "Add an order summary step to checkout and open a pull request.", mode: "build", agentId: "demo-agent-builder", projectId: "example-teleshop", status: "running", schedule: null, steps: [{ title: "Read repository instructions", status: "done" }, { title: "Plan the change", status: "done", dependsOn: 0 }, { title: "Implement summary component", status: "running", dependsOn: 1 }, { title: "Run tests", status: "pending", dependsOn: 2 }, { title: "Open pull request", status: "pending", dependsOn: 3 }], origin: "demo", createdAt: at(0, 7) },
    { id: "demo-mission-2", title: "Launch reel — autumn drop", objective: "Produce a 20 second vertical reel from the approved storyboard.", mode: "create", agentId: "demo-agent-director", projectId: "example-campaign", status: "waiting-approval", schedule: null, steps: [{ title: "Generate shots 1 to 6", status: "done" }, { title: "Assemble rough cut", status: "done", dependsOn: 0 }, { title: "Owner review of rough cut", status: "waiting-approval", dependsOn: 1 }, { title: "Final grade and export", status: "pending", dependsOn: 2 }], origin: "demo", createdAt: at(1, 15) },
    { id: "demo-mission-3", title: "Weekly competitor digest", objective: "Summarize notable changes on three competitor sites every Monday.", mode: "research", agentId: null, projectId: null, status: "failed", schedule: "Every Monday 08:00", steps: [{ title: "Open tracked pages", status: "failed" }, { title: "Compare with last week", status: "pending", dependsOn: 0 }, { title: "Write digest", status: "pending", dependsOn: 1 }], origin: "demo", createdAt: at(3, 8) },
  ] satisfies Mission[],
  approvals: [
    { id: "demo-approval-1", title: "Publish rough cut for review", detail: "Director wants to share the rough cut of the autumn reel with the review link.", action: "Share media", requestedBy: "Director", risk: "low", status: "pending", origin: "demo", createdAt: at(0, 8) },
    { id: "demo-approval-2", title: "Push branch and open pull request", detail: "Builder wants to push 4 changed files to trinity/teleshop and open a pull request.", action: "Write to repository", requestedBy: "Builder", risk: "medium", status: "pending", origin: "demo", createdAt: at(0, 10) },
    { id: "demo-approval-3", title: "Run database migration", detail: "A migration adds an order_summary table to the production database.", action: "Change database", requestedBy: "Builder", risk: "high", status: "pending", origin: "demo", createdAt: at(0, 11) },
  ] satisfies Approval[],
  skills: [
    { id: "demo-skill-review", name: "code-review", description: "Reviews a change for correctness, clarity and risk before a pull request.", version: "1.2.0", source: "GitHub: trinity/skills", author: "Trinity", license: "MIT", installStatus: "enabled", requiredTools: ["Read", "Grep"], permissions: ["Read repository files"], dependencies: [], hasScripts: false, scope: "global", activation: "automatic", assignedAgents: ["demo-agent-builder"], assignedProjects: [], securityReview: "passed", testStatus: "passed", body: "# Code review\n\nRead the diff. Check correctness first, then clarity, then risk. Report findings with file and line.", history: [], origin: "demo", updatedAt: at(5) },
    { id: "demo-skill-brand", name: "brand-voice", description: "Keeps copy and visuals inside the brand's voice and visual rules.", version: "0.4.1", source: "Uploaded SKILL.md", author: "Owner", license: "Private", installStatus: "enabled", requiredTools: [], permissions: [], dependencies: [], hasScripts: false, scope: "project", activation: "manual", assignedAgents: ["demo-agent-director"], assignedProjects: ["example-campaign"], securityReview: "passed", testStatus: "untested", body: "# Brand voice\n\nConfident, precise, never loud. Short sentences. No exclamation marks.", history: [], origin: "demo", updatedAt: at(4) },
    { id: "demo-skill-deploy", name: "deploy-checklist", description: "Runs a pre-deployment checklist with a helper script.", version: "0.1.0", source: "ZIP package", author: "Unknown", license: "Not stated", installStatus: "quarantined", requiredTools: ["Bash"], permissions: ["Run commands"], dependencies: ["node"], hasScripts: true, scope: "global", activation: "manual", assignedAgents: [], assignedProjects: [], securityReview: "not-reviewed", testStatus: "untested", body: "# Deploy checklist\n\nRun scripts/check.sh before every deployment.", history: [], origin: "demo", updatedAt: at(1) },
  ] satisfies Skill[],
  plugins: [
    { id: "demo-plugin-git", name: "Git workflow", description: "Commands and an agent for branches, commits and pull requests.", category: "Software development", version: "2.0.3", source: "GitHub: trinity/plugins", author: "Trinity", license: "MIT", adds: { skills: 2, agents: 1, commands: 4, mcpServers: 0, hooks: 0 }, permissions: ["Read and write repository"], needsCredentials: false, hasScripts: false, compatibility: "compatible", installStatus: "enabled", origin: "demo", updatedAt: at(7) },
    { id: "demo-plugin-social", name: "Social scheduler", description: "Plans and schedules posts across connected channels.", category: "Social media", version: "0.9.0", source: "Marketplace manifest", author: "Community", license: "Apache-2.0", adds: { skills: 1, agents: 0, commands: 2, mcpServers: 1, hooks: 1 }, permissions: ["Publish content", "Read analytics"], needsCredentials: true, hasScripts: true, compatibility: "partial", installStatus: "awaiting-approval", origin: "demo", updatedAt: at(2) },
  ] satisfies Plugin[],
  memory: [
    { id: "demo-memory-1", scope: "personal", title: "Preferred tone", content: "Direct and concise. No filler. Summaries before details.", source: "Stated by owner in conversation", owner: "Owner", visibility: "private", origin: "demo", createdAt: at(20), updatedAt: at(20) },
    { id: "demo-memory-2", scope: "project", title: "TELESHOP release rule", content: "Never deploy on Fridays. Every release needs a passing test run.", source: "Project instructions", owner: "Owner", visibility: "project", origin: "demo", createdAt: at(14), updatedAt: at(10) },
    { id: "demo-memory-3", scope: "decision", title: "Reels are 20 seconds", content: "Decided to keep all launch reels at 20 seconds after the spring test.", source: "Decision recorded by Director", owner: "Director", visibility: "agents", origin: "demo", createdAt: at(6), updatedAt: at(6) },
  ] satisfies MemoryRecord[],
  artifacts: [
    { id: "demo-artifact-1", title: "Launch plan", kind: "markdown", versions: [{ number: 1, content: "# Launch plan\n\n## Week 1\n- Teaser reel\n- Waitlist page\n\n## Week 2\n- Launch film\n- Email to list\n\n> Keep it quiet, then make it loud.", savedAt: at(2) }], projectId: "example-campaign", origin: "demo", createdAt: at(2) },
    { id: "demo-artifact-2", title: "Waitlist page", kind: "html", versions: [{ number: 1, content: "<main style=\"font-family:system-ui;background:#000;color:#F4F3EF;min-height:100vh;display:grid;place-items:center;text-align:center\">\n  <div>\n    <p style=\"letter-spacing:.2em;font-size:12px;color:#B3B3B3\">COMING SOON</p>\n    <h1 style=\"font-size:56px;margin:12px 0\">AUTUMN DROP</h1>\n    <button style=\"background:#FF6A00;border:0;padding:12px 24px;font-weight:600\">Join the list</button>\n  </div>\n</main>", savedAt: at(1) }], projectId: "example-campaign", origin: "demo", createdAt: at(1) },
  ] satisfies Artifact[],
  conversations: [
    { id: "demo-conv-1", title: "Autumn launch plan", projectId: "example-campaign", pinned: true, archived: false, origin: "demo", updatedAt: at(0, 9), messages: [
      { id: "demo-msg-1", role: "user", content: "Plan the autumn drop launch across two weeks. Keep it tight.", attachments: [], mode: "create", at: at(0, 9) },
      { id: "demo-msg-2", role: "assistant", content: "Here is a two-week plan.\n\n| Week | Focus | Deliverable |\n| --- | --- | --- |\n| 1 | Anticipation | Teaser reel, waitlist page |\n| 2 | Launch | Launch film, email to list |\n\n**Next actions**\n\n1. Approve the teaser storyboard.\n2. Confirm the launch date.\n\nI saved this as the artifact *Launch plan*.", attachments: [], mode: "create", at: at(0, 9), evidence: { model: "Demo model A", skills: ["brand-voice"], tools: ["Artifacts"] } },
    ] },
    { id: "demo-conv-2", title: "Checkout summary approach", projectId: "example-teleshop", pinned: false, archived: false, origin: "demo", updatedAt: at(1, 16), messages: [
      { id: "demo-msg-3", role: "user", content: "/build add an order summary step before payment", attachments: [], mode: "build", at: at(1, 16) },
      { id: "demo-msg-4", role: "assistant", content: "Plan:\n\n1. Read `AGENTS.md` and the checkout module.\n2. Add `OrderSummary` between cart and payment.\n3. Cover totals with tests.\n4. Open a pull request for your approval.\n\n```ts\nexport function orderTotal(lines: Line[]): number {\n  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);\n}\n```\n\nThis started the mission *Ship checkout summary*.", attachments: [], mode: "build", at: at(1, 16), evidence: { model: "Demo model A", skills: ["code-review"], tools: ["GitHub", "Terminal"] } },
    ] },
  ] satisfies Conversation[],
  activity: [
    { id: "demo-act-1", at: at(0, 11), kind: "approval", title: "Approval requested", detail: "Builder asked to run a database migration.", origin: "demo" },
    { id: "demo-act-2", at: at(0, 10), kind: "tool", title: "Terminal: bun test", detail: "42 passed, 0 failed.", origin: "demo" },
    { id: "demo-act-3", at: at(0, 9), kind: "skill", title: "Skill activated: brand-voice", detail: "Selected automatically for the launch plan.", origin: "demo" },
    { id: "demo-act-4", at: at(0, 8), kind: "mission", title: "Mission step completed", detail: "Assemble rough cut — Launch reel.", origin: "demo" },
    { id: "demo-act-5", at: at(3, 8), kind: "error", title: "Mission failed", detail: "Weekly competitor digest could not open tracked pages.", origin: "demo" },
  ] satisfies ActivityEvent[],
};
