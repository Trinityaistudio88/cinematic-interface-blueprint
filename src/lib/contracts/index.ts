/**
 * Typed domain contracts for TRINITY OMNI. Frontend-first: these describe the data the
 * interface works with. Backend implementations are pending (docs/INTEGRATION_REGISTRY.md).
 */
import type { Origin, Verification } from "./status";

export * from "./status";

/* ---------- Capabilities and models ---------- */

export const CAPABILITIES = [
  "text",
  "reasoning",
  "tool-calling",
  "vision",
  "image-generation",
  "video-generation",
  "audio-generation",
  "speech-recognition",
  "text-to-speech",
  "embeddings",
  "coding",
  "structured-output",
] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const CAPABILITY_LABELS: Record<Capability, string> = {
  text: "Text",
  reasoning: "Reasoning",
  "tool-calling": "Tool calling",
  vision: "Vision",
  "image-generation": "Image generation",
  "video-generation": "Video generation",
  "audio-generation": "Audio generation",
  "speech-recognition": "Speech recognition",
  "text-to-speech": "Text to speech",
  embeddings: "Embeddings",
  coding: "Coding",
  "structured-output": "Structured output",
};

export interface ModelEntry {
  id: string;
  name: string;
  providerName: string;
  connectionId: string;
  /** What the provider or owner says the model can do. */
  requested: Capability[];
  /** What a real verification confirmed. Empty until the backend can verify. */
  verified: Capability[];
  origin: Origin;
}

/* ---------- Connections ---------- */

export const PROTOCOLS = [
  "openai-compatible",
  "anthropic-compatible",
  "mcp-remote",
  "mcp-stdio",
  "rest",
  "openapi",
  "oauth",
  "webhook",
  "n8n",
  "external-agent",
  "custom-execution",
  "companion",
] as const;
export type Protocol = (typeof PROTOCOLS)[number];

export type AuthMethod =
  | "api-key"
  | "bearer-token"
  | "oauth"
  | "personal-access-token"
  | "service-account"
  | "pairing-code"
  | "none";

export interface Connection {
  id: string;
  name: string;
  templateId: string | null;
  protocol: Protocol;
  baseUrl: string;
  authMethod: AuthMethod;
  /** Reference to a secret in the future credential vault. Never the secret itself. */
  credentialRef: string | null;
  requestedCapabilities: Capability[];
  verifiedCapabilities: Capability[];
  scopes: string[];
  timeoutMs: number;
  retries: number;
  monthlyBudgetUsd: number | null;
  discoverModels: boolean;
  discoverTools: boolean;
  notes: string;
  origin: Origin;
  verification: Verification | null;
  createdAt: string;
  /** What discovery reported. Filled only by a real discovery. */
  detectedCapabilities?: Capability[];
  /** What a real test call exercised, before production verification. */
  testedCapabilities?: Capability[];
  /** Results of individual verification checks, by check id. Real results only. */
  checks?: Record<string, CheckResult>;
  /** Paused by the owner: the gateway must not route to it. */
  paused?: boolean;
  assignedProjects?: string[];
}

export interface CheckResult {
  ok: boolean;
  at: string;
  detail: string;
}

/* ---------- Skills and plugins ---------- */

export type InstallStatus = "quarantined" | "awaiting-approval" | "enabled" | "disabled";

export interface SkillVersion {
  version: string;
  body: string;
  savedAt: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  version: string;
  source: string;
  author: string;
  license: string;
  installStatus: InstallStatus;
  requiredTools: string[];
  permissions: string[];
  dependencies: string[];
  hasScripts: boolean;
  scope: "global" | "project" | "agent";
  activation: "automatic" | "manual";
  assignedAgents: string[];
  assignedProjects: string[];
  securityReview: "not-reviewed" | "passed" | "flagged";
  testStatus: "untested" | "passed" | "failed";
  body: string;
  history: SkillVersion[];
  origin: Origin;
  updatedAt: string;
}

export interface Plugin {
  id: string;
  name: string;
  description: string;
  category: string;
  version: string;
  source: string;
  author: string;
  license: string;
  adds: { skills: number; agents: number; commands: number; mcpServers: number; hooks: number };
  permissions: string[];
  needsCredentials: boolean;
  hasScripts: boolean;
  compatibility: "compatible" | "partial" | "unknown";
  installStatus: InstallStatus;
  origin: Origin;
  updatedAt: string;
}

/* ---------- Work: projects, agents, missions ---------- */

export interface Project {
  id: string;
  name: string;
  summary: string;
  kind: "software" | "assistant" | "commerce" | "creative" | "general";
  origin: Origin;
  createdAt: string;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  kind: "internal" | "external";
  modelId: string | null;
  skills: string[];
  tools: string[];
  memory: "none" | "project" | "global";
  monthlyBudgetUsd: number | null;
  approval: "always" | "sensitive-only" | "never";
  origin: Origin;
  createdAt: string;
}

export type MissionStatus =
  "draft" | "queued" | "running" | "waiting-approval" | "failed" | "completed" | "cancelled";

export interface MissionStep {
  title: string;
  status: "pending" | "running" | "done" | "failed" | "waiting-approval";
  dependsOn?: number;
}

export interface Mission {
  id: string;
  title: string;
  objective: string;
  mode: string;
  agentId: string | null;
  projectId: string | null;
  status: MissionStatus;
  schedule: string | null;
  steps: MissionStep[];
  /** What a finished mission delivered, or why it stopped. */
  result?: string | null;
  origin: Origin;
  createdAt: string;
}

export interface Approval {
  id: string;
  title: string;
  detail: string;
  action: string;
  requestedBy: string;
  risk: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected";
  origin: Origin;
  createdAt: string;
}

/* ---------- Memory, artifacts, conversations ---------- */

export const MEMORY_SCOPES = [
  "global",
  "personal",
  "project",
  "agent",
  "conversation",
  "business",
  "document",
  "procedure",
  "decision",
] as const;
export type MemoryScope = (typeof MEMORY_SCOPES)[number];

export interface MemoryRecord {
  id: string;
  scope: MemoryScope;
  title: string;
  content: string;
  source: string;
  owner: string;
  visibility: "private" | "project" | "agents";
  origin: Origin;
  createdAt: string;
  updatedAt: string;
}

export type ArtifactKind = "markdown" | "code" | "html" | "text";

export interface ArtifactVersion {
  number: number;
  content: string;
  savedAt: string;
}

export interface Artifact {
  id: string;
  title: string;
  kind: ArtifactKind;
  versions: ArtifactVersion[];
  projectId: string | null;
  origin: Origin;
  createdAt: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "notice";
  content: string;
  attachments: string[];
  mode: string;
  at: string;
  /** Observable facts about how an answer was produced. Never hidden reasoning. */
  evidence?: { model: string; skills: string[]; tools: string[] };
}

export interface Conversation {
  id: string;
  title: string;
  projectId: string | null;
  pinned: boolean;
  archived: boolean;
  messages: Message[];
  origin: Origin;
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  at: string;
  kind: "mission" | "tool" | "approval" | "connection" | "error" | "skill";
  title: string;
  detail: string;
  origin: Origin;
}

export interface BoardCard {
  id: string;
  column: string;
  title: string;
  note: string;
}

/* ---------- Developer domain (Prompt 05) ---------- */

export type RepoVisibility = "public" | "private" | "internal";
export type RepoOnboardingStatus = "not-started" | "scanning" | "partial" | "complete" | "failed";
export type DevMissionStatus =
  | "draft"
  | "planned"
  | "awaiting-approval"
  | "queued"
  | "preparing"
  | "implementing"
  | "testing"
  | "reviewing"
  | "correcting"
  | "previewing"
  | "delivering"
  | "verifying"
  | "completed"
  | "completed-with-limitations"
  | "failed"
  | "cancelled";
export type DevMissionStage =
  | "understand"
  | "plan"
  | "prepare"
  | "implement"
  | "test"
  | "review"
  | "correct"
  | "preview"
  | "approve"
  | "deliver"
  | "verify"
  | "learn";
export type ReviewSeverity = "critical" | "high" | "medium" | "low" | "info";
export type ReviewCategory =
  | "correctness"
  | "security"
  | "performance"
  | "maintainability"
  | "reliability"
  | "accessibility"
  | "type-safety"
  | "error-handling"
  | "data-integrity"
  | "authorization"
  | "integration"
  | "architecture"
  | "regression-risk";
export type ReviewDecision = "approved" | "changes-requested" | "blocked" | "pending";
export type DeploymentProvider =
  | "vercel"
  | "netlify"
  | "cloudflare-pages"
  | "render"
  | "fly-io"
  | "railway"
  | "digitalocean"
  | "aws"
  | "gcp"
  | "azure"
  | "self-hosted"
  | "unknown";
export type DeploymentStatus =
  "pending" | "building" | "deploying" | "success" | "failed" | "rolled-back" | "cancelled";
export type EnvironmentKind = "development" | "staging" | "production" | "preview" | "test";
export type ExecutionEnvironmentKind =
  "local" | "docker" | "cloud" | "container" | "vps" | "serverless";
export type ExecutionEnvironmentStatus =
  "pending" | "provisioning" | "online" | "offline" | "error" | "stopped";
export type WorkspaceStatus = "active" | "idle" | "paused" | "archived" | "deleted";
export type TerminalStatus = "idle" | "running" | "blocked" | "completed" | "failed" | "timed-out";
export type TestStatus = "pending" | "running" | "passed" | "failed" | "skipped";
export type BuildStatus = "pending" | "running" | "success" | "failed" | "cancelled";
export type PreviewStatus = "pending" | "building" | "ready" | "expired" | "failed";
export type IssueStatus = "open" | "in-progress" | "resolved" | "closed" | "duplicate";
export type IssueSeverity = "critical" | "high" | "medium" | "low" | "info";
export type PullRequestStatus = "draft" | "open" | "merged" | "closed" | "conflicts";
export type SecuritySeverity = "critical" | "high" | "medium" | "low" | "info";
export type SecurityCategory =
  "vulnerability" | "secret" | "misconfiguration" | "dependency" | "code-quality" | "compliance";
export type RecoveryKind = "rollback" | "restore" | "snapshot" | "backup" | "migration" | "cleanup";
export type RecoveryStatus = "available" | "in-progress" | "completed" | "failed";
export type EvidenceKind =
  | "log"
  | "metric"
  | "artifact"
  | "screenshot"
  | "test-result"
  | "build-output"
  | "deployment-log"
  | "security-scan"
  | "performance-report";
export type EvidenceStatus = "collecting" | "ready" | "failed" | "expired";
export type ArchitectureNodeKind =
  "service" | "database" | "queue" | "cache" | "storage" | "external" | "component" | "module";
export type ArchitectureEdgeKind =
  | "depends-on"
  | "calls"
  | "reads"
  | "writes"
  | "publishes"
  | "subscribes"
  | "authenticates"
  | "contains";
export type CommercialReadinessStatus = "not-started" | "in-progress" | "ready" | "blocked";
export type DevelopmentActivityKind =
  | "mission"
  | "commit"
  | "deployment"
  | "test"
  | "review"
  | "security"
  | "recovery"
  | "architecture"
  | "dependency"
  | "documentation";
export type DevelopmentMemoryKind =
  "decision" | "pattern" | "fact" | "preference" | "constraint" | "lesson";
export type DependencyStatus = "current" | "outdated" | "deprecated" | "vulnerable" | "unknown";
export type DocumentationKind =
  "readme" | "api" | "architecture" | "guide" | "reference" | "changelog";
export type InfrastructureType =
  | "server"
  | "database"
  | "storage"
  | "queue"
  | "cache"
  | "cdn"
  | "dns"
  | "monitoring"
  | "logging"
  | "backup";
export type InfrastructureStatus = "healthy" | "degraded" | "down" | "unknown";

export interface Repository {
  id: string;
  name: string;
  fullName: string;
  description: string;
  visibility: RepoVisibility;
  defaultBranch: string;
  language: string;
  topics: string[];
  url: string;
  cloneUrl: string;
  size: number;
  isPrivate: boolean;
  isFork: boolean;
  isArchived: boolean;
  status: "connected" | "disconnected" | "error";
  lastPushedAt: string | null;
  onboardingStatus: RepoOnboardingStatus;
  onboardingCompletedAt: string | null;
  projectId: string | null;
  origin: Origin;
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  repositoryId: string;
  name: string;
  isDefault: boolean;
  isProtected: boolean;
  aheadBy: number;
  behindBy: number;
  lastCommitSha: string | null;
  lastCommitMessage: string | null;
  lastCommitAt: string | null;
  origin: Origin;
}

export interface PullRequest {
  id: string;
  repositoryId: string;
  number: number;
  title: string;
  description: string;
  status: PullRequestStatus;
  author: string;
  baseBranch: string;
  headBranch: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  reviewDecision: ReviewDecision | null;
  mergeable: boolean;
  draft: boolean;
  createdAt: string;
  updatedAt: string;
  mergedAt: string | null;
  closedAt: string | null;
  origin: Origin;
}

export interface ReviewFinding {
  id: string;
  pullRequestId: string;
  filePath: string;
  lineStart: number | null;
  lineEnd: number | null;
  severity: ReviewSeverity;
  category: ReviewCategory;
  title: string;
  description: string;
  suggestion: string | null;
  status: "open" | "resolved" | "wontfix" | "false-positive";
  origin: Origin;
  createdAt: string;
}

export interface Issue {
  id: string;
  repositoryId: string;
  number: number;
  title: string;
  description: string;
  status: IssueStatus;
  severity: IssueSeverity;
  labels: string[];
  assignee: string | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  origin: Origin;
}

export interface DevMission {
  id: string;
  title: string;
  description: string;
  repositoryId: string;
  status: DevMissionStatus;
  currentStage: DevMissionStage | null;
  stageHistory: { stage: DevMissionStage; enteredAt: string; completedAt: string | null }[];
  acceptanceCriteria: {
    id: string;
    description: string;
    status: "pending" | "passed" | "failed" | "waived";
  }[];
  budgetLimitUsd: number | null;
  budgetUsedUsd: number;
  agentId: string | null;
  pullRequestId: string | null;
  previewId: string | null;
  startedAt: string | null;
  completedAt: string | null;
  failedAt: string | null;
  cancelledAt: string | null;
  failureReason: string | null;
  origin: Origin;
  createdAt: string;
  updatedAt: string;
}

export interface DevMissionEvent {
  id: string;
  missionId: string;
  stage: DevMissionStage | null;
  kind:
    | "stage-entered"
    | "stage-completed"
    | "stage-failed"
    | "criterion-passed"
    | "criterion-failed"
    | "budget-warning"
    | "budget-exceeded"
    | "approval-requested"
    | "approval-granted"
    | "approval-denied"
    | "retry"
    | "cancelled"
    | "completed"
    | "failed";
  message: string;
  metadata: Record<string, unknown>;
  origin: Origin;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  repositoryId: string;
  branch: string;
  status: WorkspaceStatus;
  environment: EnvironmentKind;
  createdAt: string;
  updatedAt: string;
  lastActivityAt: string | null;
  origin: Origin;
}

export interface TerminalSession {
  id: string;
  workspaceId: string;
  name: string;
  command: string | null;
  status: TerminalStatus;
  startedAt: string | null;
  endedAt: string | null;
  exitCode: number | null;
  output: string;
  error: string | null;
  origin: Origin;
}

export interface TestResult {
  id: string;
  workspaceId: string;
  suite: string;
  name: string;
  status: TestStatus;
  duration: number;
  output: string;
  error: string | null;
  stackTrace: string | null;
  origin: Origin;
  createdAt: string;
}

export interface BuildResult {
  id: string;
  workspaceId: string;
  commitSha: string;
  status: BuildStatus;
  duration: number;
  log: string;
  artifacts: string[];
  error: string | null;
  origin: Origin;
  createdAt: string;
  completedAt: string | null;
}

export interface Preview {
  id: string;
  workspaceId: string;
  url: string;
  status: PreviewStatus;
  device: "desktop" | "tablet" | "mobile";
  expiresAt: string | null;
  createdAt: string;
  origin: Origin;
}

export interface Deployment {
  id: string;
  repositoryId: string;
  environment: EnvironmentKind;
  provider: DeploymentProvider;
  status: DeploymentStatus;
  commitSha: string;
  branch: string;
  url: string | null;
  previousDeploymentId: string | null;
  rollbackOf: string | null;
  deployedBy: string;
  duration: number | null;
  logs: string;
  error: string | null;
  origin: Origin;
  createdAt: string;
  deployedAt: string | null;
}

export interface EnvVariable {
  id: string;
  name: string;
  environment: EnvironmentKind;
  kind: "secret" | "config" | "url" | "credential-ref";
  status: "configured" | "missing" | "invalid" | "expired" | "unverified" | "rotated";
  lastVerifiedAt: string | null;
  projectId: string | null;
  origin: Origin;
}

export interface Commit {
  sha: string;
  message: string;
  author: string;
  date: string;
  filesChanged: number;
  additions: number;
  deletions: number;
}

/** External package metadata is descriptive, never an execution authorization. */
export const PACKAGE_COMPATIBILITY = [
  "compatible",
  "compatible-with-configuration",
  "compatible-through-adapter",
  "requires-local-companion",
  "requires-backend-worker",
  "unsupported",
  "not-yet-verified",
] as const;
export type PackageCompatibility = (typeof PACKAGE_COMPATIBILITY)[number];
export interface CatalogEntry {
  id: string;
  kind: "skill" | "plugin";
  name: string;
  description: string;
  version: string;
  author: string;
  license: string;
  source: string;
  compatibility: PackageCompatibility;
  adds?: { skills: number; agents: number; commands: number; tools: number };
  origin: Origin;
}
export interface SkillUsageEvent {
  id: string;
  skillId: string;
  agentId: string | null;
  missionId: string | null;
  intent: string;
  outcome: "completed" | "completed-with-corrections" | "failed" | "rejected";
  ownerRating?: number;
  at: string;
  origin: Origin;
}
export interface EvidenceRef {
  id: string;
  kind: EvidenceKind;
  source: string;
  createdAt: string;
}
export interface OnboardingStep {
  id: string;
  title: string;
  status: "pending" | "running" | "passed" | "failed";
  evidence?: EvidenceRef[];
}
export interface RepoFile {
  path: string;
  kind: "file" | "directory";
  sha: string;
  size?: number;
}
