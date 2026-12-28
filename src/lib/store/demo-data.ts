import type {
  Agent,
  AgentCapabilityBinding,
  Approval,
  ArchitectureEdge,
  ArchitectureNode,
  Artifact,
  AuditEvent,
  Automation,
  BillingPlan,
  Branch,
  Build,
  CatalogEntry,
  ChatMessage,
  Commit,
  Connection,
  Connector,
  ContextItem,
  Credential,
  Deployment,
  Dependency,
  DevMission,
  DeveloperDoc,
  Evidence,
  ExecutionEnvironment,
  FileNode,
  ImportRecord,
  InfrastructureConnection,
  Issue,
  KnowledgeEntry,
  ModelEndpoint,
  Notification,
  OmniProject,
  PluginDraft,
  Preview,
  PullRequest,
  RecoveryPoint,
  Repository,
  Routine,
  SecurityFinding,
  Skill,
  SkillDraft,
  SkillUsageEvent,
  Task,
  Terminal,
  TestRun,
  Tool,
  Workspace,
} from "@/lib/contracts";

const now = "2026-10-13T14:00:00.000Z";

export const DEMO_PROJECTS: OmniProject[] = [
  {
    id: "prj-summit",
    name: "Summit Leadership Summit",
    description: "Multi-city leadership conference content engine.",
    status: "active",
    priority: "high",
    tags: ["events", "video", "campaign"],
    createdAt: "2026-09-02T09:00:00.000Z",
    updatedAt: now,
    owner: "Milla",
    workspace: "Trinity Studio",
  },
  {
    id: "prj-tele",
    name: "TELESHOP platform",
    description: "Telegram store creation product and its marketing site.",
    status: "active",
    priority: "high",
    tags: ["product", "web"],
    createdAt: "2026-08-20T09:00:00.000Z",
    updatedAt: now,
    owner: "Milla",
    workspace: "Trinity Digital",
  },
];

export const DEMO: {
  projects: OmniProject[];
  chats: ChatMessage[];
  artifacts: Artifact[];
  files: FileNode[];
  tasks: Task[];
  approvals: Approval[];
  notifications: Notification[];
  audit: AuditEvent[];
  connectors: Connector[];
  connections: Connection[];
  credentials: Credential[];
  models: ModelEndpoint[];
  agents: Agent[];
  skills: Skill[];
  tools: Tool[];
  automations: Automation[];
  environments: ExecutionEnvironment[];
  contexts: ContextItem[];
  knowledge: KnowledgeEntry[];
  routines: Routine[];
  plans: BillingPlan[];
  catalog: CatalogEntry[];
  skillUsage: SkillUsageEvent[];
  agentBindings: AgentCapabilityBinding[];
  importedPackages: ImportRecord[];
  skillDrafts: SkillDraft[];
  pluginDrafts: PluginDraft[];
  skillVersions: Skill[];
  skillReviews: { id: string; skillId: string; reviewer: string; rating: number; comment: string; at: string }[];
  skillMetrics: { id: string; skillId: string; metric: string; value: number; at: string }[];
  skillPermissions: { id: string; skillId: string; permission: string; granted: boolean }[];
  skillSchedules: { id: string; skillId: string; schedule: string; enabled: boolean }[];
  skillTemplates: { id: string; name: string; description: string; category: string }[];
  pluginComponents: { id: string; pluginId: string; component: string; version: string }[];
  pluginVersions: { id: string; pluginId: string; version: string; changelog: string; at: string }[];
  pluginReviews: { id: string; pluginId: string; reviewer: string; rating: number; comment: string; at: string }[];
  pluginMetrics: { id: string; pluginId: string; metric: string; value: number; at: string }[];
  pluginDependencies: { id: string; pluginId: string; dependency: string; version: string }[];
  pluginInstallations: { id: string; pluginId: string; environmentId: string; installedAt: string }[];
  pluginConflicts: { id: string; pluginId: string; conflictWith: string; description: string }[];
  repositories: Repository[];
  branches: Branch[];
  commits: Commit[];
  pullRequests: PullRequest[];
  issues: Issue[];
  devMissions: DevMission[];
  workspaces: Workspace[];
  terminals: Terminal[];
  tests: TestRun[];
  builds: Build[];
  previews: Preview[];
  deployments: Deployment[];
  securityFindings: SecurityFinding[];
  recoveryPoints: RecoveryPoint[];
  evidence: Evidence[];
  architectureNodes: ArchitectureNode[];
  architectureEdges: ArchitectureEdge[];
  dependencies: Dependency[];
  developerDocs: DeveloperDoc[];
  infrastructureConnections: InfrastructureConnection[];
} = {
  projects: DEMO_PROJECTS,
  chats: [
    {
      id: "msg-1",
      conversationId: "conv-summit-reel",
      role: "user",
      content: "Create a 30-second Instagram reel for the Medellín keynote, warm and cinematic.",
      createdAt: "2026-10-13T13:40:00.000Z",
      status: "complete",
      attachments: [],
    },
    {
      id: "msg-2",
      conversationId: "conv-summit-reel",
      role: "assistant",
      content:
        "I drafted a three-scene storyboard and generated two keyframes. Scene 2 is waiting for your approval because it uses the speaker's likeness.",
      createdAt: "2026-10-13T13:41:00.000Z",
      status: "complete",
      attachments: ["art-keyframe-2"],
    },
  ],
  artifacts: [
    {
      id: "art-keyframe-2",
      title: "Keyframe — speaker on stage",
      kind: "image",
      status: "pending-review",
      projectId: "prj-summit",
      createdAt: "2026-10-13T13:38:00.000Z",
      updatedAt: now,
      version: 2,
      origin: "generated",
      verification: "ai-generated",
    },
    {
      id: "art-shotlist",
      title: "Shot list v3",
      kind: "document",
      status: "approved",
      projectId: "prj-summit",
      createdAt: "2026-10-12T10:00:00.000Z",
      updatedAt: now,
      version: 3,
      origin: "ai-generated",
      verification: "owner-reviewed",
    },
  ],
  files: [
    { id: "f1", name: "summit", kind: "folder", path: "/summit", parentId: null, size: null, modifiedAt: now, origin: "user-uploaded", verification: "imported" },
    { id: "f2", name: "reel-medellin", kind: "folder", path: "/summit/reel-medellin", parentId: "f1", size: null, modifiedAt: now, origin: "user-uploaded", verification: "imported" },
    { id: "f3", name: "shot-list-v3.md", kind: "file", path: "/summit/reel-medellin/shot-list-v3.md", parentId: "f2", size: 18432, modifiedAt: now, origin: "ai-generated", verification: "ai-generated" },
    { id: "f4", name: "keynote-speech.txt", kind: "file", path: "/summit/keynote-speech.txt", parentId: "f1", size: 40211, modifiedAt: now, origin: "user-uploaded", verification: "imported" },
  ],
  tasks: [
    { id: "t1", title: "Approve speaker likeness in scene 2", status: "waiting", priority: "high", projectId: "prj-summit", owner: "Milla", dueAt: null, createdAt: now, updatedAt: now, origin: "system-observed", verification: "observed" },
    { id: "t2", title: "Render 4K export", status: "queued", priority: "medium", projectId: "prj-summit", owner: "Studio agent", dueAt: null, createdAt: now, updatedAt: now, origin: "ai-generated", verification: "inferred" },
  ],
  approvals: [
    { id: "ap1", title: "Use speaker likeness in generated video", detail: "Scene 2 replaces the stage backdrop with a generated portrait.", risk: "high", status: "pending", requestedBy: "Studio agent", requestedAt: now, projectId: "prj-summit", origin: "ai-generated", verification: "ai-generated" },
    { id: "ap2", title: "Publish carousel to Instagram", detail: "Scheduled for tomorrow 09:00.", risk: "medium", status: "approved", requestedBy: "Publishing agent", requestedAt: now, projectId: "prj-summit", origin: "system-observed", verification: "owner-reviewed" },
  ],
  notifications: [
    { id: "n1", title: "Render complete", body: "reel-medellin-v2.mp4 is ready for review.", kind: "success", read: false, createdAt: now, link: "/studio/export" },
    { id: "n2", title: "Connection expired", body: "Instagram token needs to be refreshed.", kind: "warning", read: false, createdAt: now, link: "/control/connections" },
  ],
  audit: [
    { id: "a1", actor: "Milla", action: "approved", target: "Carousel publish", at: now, origin: "owner-entered", verification: "owner-reviewed" },
    { id: "a2", actor: "Studio agent", action: "generated", target: "keyframe-2", at: now, origin: "system-observed", verification: "observed" },
  ],
  connectors: [
    { templateId: "github", name: "GitHub", category: "developer", description: "Repositories, pull requests, issues.", docsUrl: "https://docs.github.com", fields: [{ key: "token", label: "Personal access token", type: "secret", required: true, help: "Fine-grained token with repo scope." }] },
    { templateId: "supabase", name: "Supabase", category: "data", description: "Postgres database, auth and storage.", docsUrl: "https://supabase.com/docs", fields: [{ key: "url", label: "Project URL", type: "text", required: true }, { key: "serviceRoleKey", label: "Service role key", type: "secret", required: true, help: "Server-side only." }] },
    { templateId: "n8n", name: "n8n", category: "automation", description: "Workflow automation.", docsUrl: "https://docs.n8n.io", fields: [{ key: "url", label: "Instance URL", type: "url", required: true }, { key: "apiKey", label: "API key", type: "secret", required: true }] },
    { templateId: "vercel", name: "Vercel", category: "hosting", description: "Frontend hosting and previews.", docsUrl: "https://vercel.com/docs", fields: [{ key: "token", label: "Access token", type: "secret", required: true }] },
    { templateId: "openai", name: "OpenAI", category: "ai", description: "GPT models for text and reasoning.", docsUrl: "https://platform.openai.com/docs", fields: [{ key: "apiKey", label: "API key", type: "secret", required: true }] },
    { templateId: "replicate", name: "Replicate", category: "media", description: "Image, video and audio models.", docsUrl: "https://replicate.com/docs", fields: [{ key: "token", label: "API token", type: "secret", required: true }] },
    { templateId: "instagram", name: "Instagram", category: "social", description: "Publishing and insights.", docsUrl: "https://developers.facebook.com/docs/instagram", fields: [{ key: "accessToken", label: "Access token", type: "secret", required: true }] },
    { templateId: "youtube", name: "YouTube", category: "social", description: "Upload and channel management.", docsUrl: "https://developers.google.com/youtube", fields: [{ key: "apiKey", label: "API key", type: "secret", required: true }] },
  ],
  connections: [
    { id: "conn-github", templateId: "github", name: "GitHub — Trinityaistudio88", status: "connected", account: "Trinityaistudio88", scopes: ["repo", "workflow"], lastSyncAt: "2026-10-13T12:00:00.000Z", lastError: null, health: "healthy", origin: "owner-entered", verification: "verified" },
    { id: "conn-supabase", templateId: "supabase", name: "Supabase — omni-prod", status: "error", account: null, scopes: ["database"], lastSyncAt: "2026-10-12T08:00:00.000Z", lastError: "Token expired", health: "degraded", origin: "owner-entered", verification: "verified" },
    { id: "conn-instagram", templateId: "instagram", name: "Instagram — @trinity.studio", status: "attention", account: "@trinity.studio", scopes: ["instagram_basic", "instagram_content_publish"], lastSyncAt: null, lastError: null, health: "unknown", origin: "owner-entered", verification: "owner-reviewed" },
  ],
  credentials: [
    { id: "cred-1", name: "GitHub PAT", kind: "token", connectionId: "conn-github", maskedHint: "ghp_••••••••3f9a", createdAt: now, lastUsedAt: now, expiresAt: null, status: "active" },
    { id: "cred-2", name: "Supabase service role", kind: "api-key", connectionId: "conn-supabase", maskedHint: "••••••••", createdAt: now, lastUsedAt: null, expiresAt: "2026-11-01", status: "expiring" },
  ],
  models: [
    { id: "m-gpt", provider: "OpenAI", model: "gpt-5", capabilities: ["text", "reasoning", "tools"], contextWindow: 400000, costPer1kInput: 0.00125, costPer1kOutput: 0.01, latencyMs: 900, status: "available", lastCheckedAt: now },
    { id: "m-claude", provider: "Anthropic", model: "claude-opus-4-1", capabilities: ["text", "reasoning", "vision", "tools"], contextWindow: 200000, costPer1kInput: 0.015, costPer1kOutput: 0.075, latencyMs: 1200, status: "available", lastCheckedAt: now },
    { id: "m-llama", provider: "Meta", model: "llama-4-70b", capabilities: ["text", "tools"], contextWindow: 128000, costPer1kInput: 0.0006, costPer1kOutput: 0.0012, latencyMs: 400, status: "rate-limited", lastCheckedAt: now },
  ],
  agents: [
    { id: "ag-director", name: "Creative Director", role: "Strategy and quality", description: "Plans campaigns, reviews outputs, protects brand.", skills: ["brand-voice", "storyboard"], permissions: ["approve-content", "edit-brief"], status: "active", provider: "Anthropic", model: "claude-opus-4-1", autonomy: "supervised", successRate: 0.92, tasksCompleted: 41, lastActiveAt: now },
    { id: "ag-producer", name: "Studio Producer", role: "Execution", description: "Generates images, video, audio and exports.", skills: ["image-gen", "video-gen", "audio-gen"], permissions: ["generate-media", "export"], status: "active", provider: "OpenAI", model: "gpt-5", autonomy: "autonomous", successRate: 0.88, tasksCompleted: 132, lastActiveAt: now },
    { id: "ag-publisher", name: "Publisher", role: "Distribution", description: "Schedules and publishes content.", skills: ["social-publish"], permissions: ["publish"], status: "paused", provider: "OpenAI", model: "gpt-5-mini", autonomy: "approval-required", successRate: 0.8, tasksCompleted: 57, lastActiveAt: "2026-10-12T09:00:00.000Z" },
  ],
  skills: [
    { id: "sk-brand", name: "Brand voice", description: "Apply brand tone, vocabulary and banned words.", version: "1.4.0", status: "published", triggers: ["rewrite", "caption"], requiredTools: [], permissions: ["read-brand-kit"], inputSchema: {}, outputSchema: {}, origin: "user-created", verification: "owner-reviewed" },
    { id: "sk-shotlist", name: "Shot list generator", description: "Turn a script into a shot list.", version: "0.9.2", status: "draft", triggers: ["storyboard"], requiredTools: ["tool-timeline"], permissions: [], inputSchema: {}, outputSchema: {}, origin: "ai-generated", verification: "unverified" },
  ],
  tools: [
    { id: "tool-timeline", name: "Timeline editor", kind: "ui", description: "Multi-track video editor.", version: "0.1.0", status: "draft", provider: null, permissions: ["read-artifacts"], origin: "user-created", verification: "unverified" },
  ],
  automations: [
    { id: "auto-1", name: "Weekly campaign recap", description: "Every Monday, summarize performance and propose next steps.", trigger: { kind: "schedule", expression: "0 8 * * 1", timezone: "America/Bogota" }, status: "active", owner: "Director agent", lastRunAt: "2026-10-12T13:00:00.000Z", nextRunAt: "2026-10-19T13:00:00.000Z", successRate: 1, runs: 6, origin: "user-created", verification: "owner-reviewed" },
  ],
  environments: [
    { id: "env-cloud-1", name: "Cloud worker · us-east", kind: "cloud", status: "online", capabilities: ["shell", "browser", "build"], region: "us-east-1", lastHeartbeatAt: now, resources: { cpu: 4, memoryGb: 8, diskGb: 40 } },
    { id: "env-phone-1", name: "Pixel 8 · home", kind: "phone", status: "offline", capabilities: ["camera", "notifications"], region: null, lastHeartbeatAt: "2026-10-12T20:00:00.000Z", resources: null },
  ],
  contexts: [
    { id: "ctx-1", name: "Summit brand kit", description: "Colors, fonts, tone and logo rules.", kind: "brand", scope: "project", projectId: "prj-summit", source: "user-uploaded", freshness: "fresh", sizeTokens: 3200, attachedTo: ["conv-summit-reel"], origin: "user-uploaded", verification: "owner-reviewed" },
    { id: "ctx-2", name: "Past campaign results", description: "Performance of 2025 campaigns.", kind: "document", scope: "workspace", projectId: null, source: "google-drive", freshness: "stale", sizeTokens: 18000, attachedTo: [], origin: "imported", verification: "inferred" },
  ],
  knowledge: [
    { id: "k1", title: "Voice-over pacing guide", summary: "How Omni should pace narration for reels.", tags: ["video", "voice"], updatedAt: now, origin: "user-uploaded", verification: "owner-reviewed" },
  ],
  routines: [
    { id: "r1", name: "Morning brief", schedule: "0 7 * * *", timezone: "America/Bogota", status: "active", lastRunAt: now, nextRunAt: "2026-10-14T12:00:00.000Z", actions: ["Summarize approvals", "Check connection health"] },
  ],
  plans: [
    { id: "plan-free", name: "Free", priceMonthly: 0, currency: "USD", limits: { seats: 1, projects: 2, executionsPerMonth: 50 }, features: ["Command center", "3 environments"], status: "current", renewalAt: null },
    { id: "plan-pro", name: "Pro", priceMonthly: 49, currency: "USD", limits: { seats: 3, projects: 20, executionsPerMonth: 2000 }, features: ["All environments", "Studio media", "Priority workers"], status: "available", renewalAt: null },
  ],
  catalog: [
    {
      id: "cat-summarize",
      name: "Document summarizer",
      description: "Summarize long documents into key points and action items.",
      kind: "skill",
      version: "1.0.0",
      author: "Trinity",
      license: "MIT",
      compatibility: "compatible",
      source: "official",
      tags: ["documents", "summarization"],
      downloads: 1240,
      rating: 4.6,
      createdAt: "2026-09-01T00:00:00.000Z",
      updatedAt: now,
      origin: "system-observed",
      verification: "verified",
    },
    {
      id: "cat-video-pipeline",
      name: "Video production pipeline",
      description: "End-to-end video creation: script, storyboard, render, export.",
      kind: "plugin",
      version: "2.1.0",
      author: "Trinity",
      license: "Proprietary",
      compatibility: "compatible-with-configuration",
      source: "official",
      tags: ["video", "production"],
      downloads: 890,
      rating: 4.8,
      adds: { skills: 3, tools: 2, ui: 1 },
      createdAt: "2026-08-15T00:00:00.000Z",
      updatedAt: now,
      origin: "system-observed",
      verification: "verified",
    },
    {
      id: "cat-brand-kit",
      name: "Brand kit starter",
      description: "Template for creating and managing brand kits.",
      kind: "template",
      version: "1.0.0",
      author: "Community",
      license: "CC-BY-4.0",
      compatibility: "compatible",
      source: "community",
      tags: ["branding", "template"],
      downloads: 456,
      rating: 4.2,
      createdAt: "2026-07-20T00:00:00.000Z",
      updatedAt: now,
      origin: "system-observed",
      verification: "verified",
    },
  ],
  skillUsage: [
    {
      id: "su-1",
      skillId: "sk-brand",
      agentId: "ag-director",
      missionId: "msn-001",
      intent: "Rewrite campaign caption in brand voice",
      outcome: "completed",
      ownerRating: 5,
      at: "2026-10-12T15:30:00.000Z",
      origin: "system-observed",
      verification: "observed",
    },
    {
      id: "su-2",
      skillId: "sk-shotlist",
      agentId: "ag-producer",
      missionId: "msn-002",
      intent: "Generate shot list from keynote script",
      outcome: "completed-with-corrections",
      ownerRating: 3,
      at: "2026-10-12T16:00:00.000Z",
      origin: "system-observed",
      verification: "observed",
    },
  ],
  agentBindings: [
    {
      id: "ab-1",
      agentId: "ag-director",
      skillIds: ["sk-brand"],
      toolIds: [],
      permissions: ["read-brand-kit", "approve-content"],
      active: true,
      createdAt: "2026-09-15T00:00:00.000Z",
      updatedAt: now,
    },
    {
      id: "ab-2",
      agentId: "ag-producer",
      skillIds: ["sk-shotlist"],
      toolIds: ["tool-timeline"],
      permissions: ["generate-media", "export"],
      active: true,
      createdAt: "2026-09-15T00:00:00.000Z",
      updatedAt: now,
    },
  ],
  importedPackages: [],
  skillDrafts: [],
  pluginDrafts: [],
  skillVersions: [],
  skillReviews: [],
  skillMetrics: [],
  skillPermissions: [],
  skillSchedules: [],
  skillTemplates: [],
  pluginComponents: [],
  pluginVersions: [],
  pluginReviews: [],
  pluginMetrics: [],
  pluginDependencies: [],
  pluginInstallations: [],
  pluginConflicts: [],
  repositories: [
    {
      id: "repo-1",
      name: "Trinityaistudio88/cinematic-interface-blueprint",
      fullName: "Trinityaistudio88/cinematic-interface-blueprint",
      description: "TRINITY OMNI cinematic interface blueprint",
      url: "https://github.com/Trinityaistudio88/cinematic-interface-blueprint",
      defaultBranch: "main",
      private: false,
      status: "connected",
      lastSyncAt: now,
      createdAt: "2026-12-20T00:00:00.000Z",
      updatedAt: now,
    },
  ],
  branches: [
    { id: "br-1", repositoryId: "repo-1", name: "main", isDefault: true, protected: false, aheadBy: 0, behindBy: 0, lastCommitAt: now },
    { id: "br-2", repositoryId: "repo-1", name: "feature/prompt-05", isDefault: false, protected: false, aheadBy: 3, behindBy: 0, lastCommitAt: now },
  ],
  commits: [
    { sha: "a1b2c3d", message: "feat: implement Prompt 05 — Omni Developer environment", author: "Dani", date: "2026-12-27T00:00:00.000Z", filesChanged: 21, additions: 14124, deletions: 0 },
    { sha: "e4f5g6h", message: "feat: implement Prompt 04 — skill/plugin OS", author: "Dani", date: "2026-12-26T00:00:00.000Z", filesChanged: 15, additions: 8200, deletions: 0 },
    { sha: "i7j8k9l", message: "feat: implement Prompt 03 — frontend screens", author: "Dani", date: "2026-12-25T00:00:00.000Z", filesChanged: 12, additions: 5400, deletions: 0 },
  ],
  pullRequests: [],
  issues: [],
  devMissions: [],
  workspaces: [],
  terminals: [],
  tests: [],
  builds: [],
  previews: [],
  deployments: [],
  securityFindings: [],
  recoveryPoints: [],
  evidence: [],
  architectureNodes: [],
  architectureEdges: [],
  dependencies: [],
  developerDocs: [],
  infrastructureConnections: [],
};
