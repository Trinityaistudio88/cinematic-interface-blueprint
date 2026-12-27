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
  | "draft"
  | "queued"
  | "running"
  | "waiting-approval"
  | "failed"
  | "completed";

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
