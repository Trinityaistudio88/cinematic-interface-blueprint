/**
 * Single API client abstraction. Every backend call in the interface goes through `services`.
 *
 * PENDING BACKEND: no service below is implemented. Each returns a typed "not available"
 * result naming what it needs. It never simulates success. When a backend exists, replace
 * the implementation here (for example with server functions) without touching screens.
 */
import type {
  Capability,
  CatalogEntry,
  CheckResult,
  Commit,
  Connection,
  Deployment,
  DevMission,
  DevMissionStage,
  DevMissionStatus,
  EnvironmentKind,
  DeploymentProvider,
  EvidenceKind,
  EvidenceRef,
  Issue,
  Message,
  ModelEntry,
  OnboardingStep,
  PullRequest,
  RepoFile,
  Repository,
  ReviewFinding,
  TerminalSession,
  TestResult,
  BuildResult,
} from "@/lib/contracts";
import { ownerSession, projectRow, memoryRow, type OwnerSession, type ProjectInput, type ProjectRow, type MemoryInput, type MemoryRow } from "@/lib/contracts/foundation";
import { chatConversation, chatSummary, engineStatus, PROMPT_LIMIT, type ChatConversation, type ChatSummary, type EngineStatus } from "@/lib/contracts/engine";
import { answerMessage } from "@/lib/engine-chat";
import { z } from "zod";
import type { RequirementId } from "@/lib/registry/requirements";

export type ServiceResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      reason: "backend-required" | "not-configured" | "permission-denied" | "failed";
      message: string;
      requires: RequirementId[];
    };

function pending<T>(message: string, requires: RequirementId[]): Promise<ServiceResult<T>> {
  return Promise.resolve({ ok: false, reason: "backend-required", message, requires });
}

async function foundationRequest<T>(path: string, schema: z.ZodType<T>, method = "GET", data?: unknown): Promise<ServiceResult<T>> {
  try {
    const response = await fetch("/api/omni/v1" + path, {
      method, credentials: "same-origin", cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(15000),
      ...(data === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    });
    if (!response.ok) return { ok:false, reason:response.status === 401 || response.status === 403 ? "permission-denied" : response.status === 503 ? "not-configured" : "failed", message:response.status === 409 ? "This record changed elsewhere. Refresh before editing." : response.status === 401 ? "Your owner session expired. Sign in again." : "The secure workspace operation could not be completed.", requires:["sign-in","storage"] };
    const result = schema.safeParse(await response.json());
    if (result.success) return { ok:true, data:result.data };
  } catch { /* no provider payloads or tokens in errors */ }
  return { ok:false, reason:"failed", message:"The secure workspace is unavailable.", requires:["sign-in","storage"] };
}
/** Plain words for each answer of `src/lib/server/engine.ts`. */
const ENGINE_PROBLEMS: Record<string, [string, RequirementId[]]> = {
  "not-configured": ["No AI model is connected yet, so nothing was sent.", ["sign-in", "private-engine"]],
  "engine-not-configured": ["Your private engine is not connected yet, so nothing was sent.", ["private-engine"]],
  "engine-refused": ["Your private engine refused Jarvis. Check that both servers hold the same token.", ["private-engine"]],
  "engine-unavailable": ["Your private engine did not answer.", ["private-engine"]],
  "engine-paused": ["Your private engine is paused or has no active plan.", []],
  "model-not-configured": ["Your private engine has no AI model it can use.", ["model-provider"]],
  budget: ["The engine's usage limit was reached, so nothing was sent.", []],
  busy: ["The previous message in this conversation is still being answered.", []],
  "conversation-full": ["This conversation is full. Start a new one.", []],
  "too-many-conversations": ["The engine keeps 100 conversations. Delete one to start another.", []],
  "not-found": ["This conversation is no longer in your private engine.", []],
  "answer-unconfirmed": ["No answer arrived. The message may already have been processed, so it was not sent again.", []],
  unauthorized: ["Your owner session expired. Sign in again.", ["sign-in"]],
};
async function engineRequest<T>(path: string, schema: z.ZodType<T>, method = "GET", data?: unknown): Promise<ServiceResult<T>> {
  const sending = method === "POST";
  let code = sending ? "answer-unconfirmed" : "engine-unavailable";
  try {
    const response = await fetch("/api/omni/v1/engine" + path, {
      method, credentials: "same-origin", cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(sending ? 120_000 : 20_000),
      ...(data === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    });
    const body: unknown = await response.json();
    if (response.ok) {
      const result = schema.safeParse(body);
      if (result.success) return { ok: true, data: result.data };
    } else {
      const named = z.object({ error: z.string() }).safeParse(body);
      if (named.success && Object.hasOwn(ENGINE_PROBLEMS, named.data.error)) code = named.data.error;
    }
  } catch { /* the default code already describes an unknown outcome */ }
  const [message, requires] = ENGINE_PROBLEMS[code]!;
  return { ok: false, reason: code === "unauthorized" ? "permission-denied" : code.endsWith("not-configured") ? "not-configured" : "failed", message, requires };
}
export interface OmniServices {
  foundation: {
    session(): Promise<ServiceResult<OwnerSession>>;
    listProjects(): Promise<ServiceResult<ProjectRow[]>>;
    createProject(data: ProjectInput): Promise<ServiceResult<ProjectRow>>;
    listMemory(projectId: string | null): Promise<ServiceResult<MemoryRow[]>>;
    createMemory(data: MemoryInput): Promise<ServiceResult<MemoryRow>>;
    updateMemory(id: string, revision: number, data: MemoryInput): Promise<ServiceResult<MemoryRow>>;
    deleteMemory(id: string, revision: number, projectId: string | null): Promise<ServiceResult<{deleted:true}>>;
  };
  intelligence: {
    send(input: { conversationId: string; message: Message; modelId: string | null }): Promise<
      ServiceResult<Message>
    >;
    compare(input: { prompt: string; modelIds: string[] }): Promise<ServiceResult<Message[]>>;
    status(): Promise<ServiceResult<EngineStatus>>;
    listConversations(): Promise<ServiceResult<ChatSummary[]>>;
    getConversation(id: string): Promise<ServiceResult<ChatConversation>>;
    deleteConversation(id: string): Promise<ServiceResult<{ deleted: true }>>;
  };
  connections: {
    test(connection: Connection): Promise<ServiceResult<{ latencyMs: number }>>;
    discoverModels(connection: Connection | null): Promise<ServiceResult<ModelEntry[]>>;
    verifyCapabilities(modelId: string): Promise<ServiceResult<Capability[]>>;
    storeCredential(connectionId: string): Promise<ServiceResult<{ credentialRef: string }>>;
    rotateCredential(connectionId: string): Promise<ServiceResult<{ credentialRef: string }>>;
    revokeCredential(connectionId: string): Promise<ServiceResult<{ revokedAt: string }>>;
    startOAuth(connection: Connection): Promise<ServiceResult<{ authorizeUrl: string }>>;
    runCheck(connection: Connection, checkId: string): Promise<ServiceResult<CheckResult>>;
    discoverTools(connection: Connection): Promise<ServiceResult<{ tools: string[]; resources: string[] }>>;
  };
  gateway: {
    route(input: { modelId: string | null }): Promise<ServiceResult<{ connectionId: string; modelId: string }>>;
  };
  packages: {
    inspectArchive(fileName: string): Promise<ServiceResult<{ files: string[] }>>;
    importFromGitHub(url: string): Promise<ServiceResult<{ files: string[] }>>;
    activate(id: string): Promise<ServiceResult<{ activatedAt: string }>>;
    searchCatalog(query?: string): Promise<ServiceResult<CatalogEntry[]>>;
    installFromCatalog(entryId: string): Promise<ServiceResult<{ installedId: string }>>;
    recordSkillUsage(input: { skillId: string; agentId?: string; missionId?: string; intent: string; outcome: "completed" | "completed-with-corrections" | "failed" | "rejected"; ownerRating?: number }): Promise<ServiceResult<{ eventId: string }>>;
    computeSkillEffectiveness(skillId: string): Promise<ServiceResult<{ score: number | null; useCount: number }>>;
  };
  agentRuntime: {
    start(agentId: string): Promise<ServiceResult<{ runId: string }>>;
    assignCapabilities(bindingId: string): Promise<ServiceResult<{ appliedAt: string }>>;
    checkHealth(agentId: string): Promise<ServiceResult<{ status: "healthy" | "degraded" | "offline"; lastSeenAt: string }>>;
  };
  missions: {
    start(missionId: string): Promise<ServiceResult<{ runId: string }>>;
  };
  media: {
    generate(input: { medium: string; prompt: string }): Promise<ServiceResult<{ assetId: string }>>;
  };
  sessions: {
    pair(kind: "browser" | "computer" | "phone"): Promise<ServiceResult<{ sessionId: string }>>;
  };
  voice: {
    startConversation(): Promise<ServiceResult<{ sessionId: string }>>;
  };
  /* ---------- Developer domain (Prompt 05) ---------- */
  repositories: {
    list(projectId?: string): Promise<ServiceResult<Repository[]>>;
    get(id: string): Promise<ServiceResult<Repository>>;
    importFromGitHub(url: string, projectId?: string): Promise<ServiceResult<Repository>>;
    sync(id: string): Promise<ServiceResult<Repository>>;
    inspect(id: string): Promise<ServiceResult<{ steps: OnboardingStep[] }>>;
    onboard(id: string): Promise<ServiceResult<{ steps: OnboardingStep[] }>>;
    assignAgents(id: string, agentIds: string[]): Promise<ServiceResult<{ assignedAt: string }>>;
    linkProject(id: string, projectId: string): Promise<ServiceResult<{ linkedAt: string }>>;
  };
  files: {
    list(repoId: string, branch: string, path?: string): Promise<ServiceResult<RepoFile[]>>;
    read(repoId: string, branch: string, path: string): Promise<ServiceResult<{ content: string; language?: string }>>;
    write(repoId: string, branch: string, path: string, content: string): Promise<ServiceResult<{ committed: boolean }>>;
    create(repoId: string, branch: string, path: string, content: string): Promise<ServiceResult<{ committed: boolean }>>;
    delete(repoId: string, branch: string, path: string): Promise<ServiceResult<{ committed: boolean }>>;
    rename(repoId: string, branch: string, from: string, to: string): Promise<ServiceResult<{ committed: boolean }>>;
    search(repoId: string, branch: string, query: string): Promise<ServiceResult<{ results: Array<{ path: string; line: number; text: string }> }>>;
  };
  branches: {
    list(repoId: string): Promise<ServiceResult<string[]>>;
    create(repoId: string, name: string, from: string): Promise<ServiceResult<{ branch: string }>>;
    switch(repoId: string, branch: string): Promise<ServiceResult<{ switchedAt: string }>>;
    delete(repoId: string, branch: string): Promise<ServiceResult<{ deletedAt: string }>>;
    compare(repoId: string, from: string, to: string): Promise<ServiceResult<{ files: string[]; commits: number }>>;
  };
  commits: {
    list(repoId: string, branch: string, limit?: number): Promise<ServiceResult<Commit[]>>;
    get(repoId: string, sha: string): Promise<ServiceResult<Commit>>;
    diff(repoId: string, sha: string): Promise<ServiceResult<{ files: string[]; additions: number; deletions: number }>>;
  };
  diffs: {
    get(repoId: string, base: string, head: string): Promise<ServiceResult<{ files: Array<{ path: string; status: string; additions: number; deletions: number; patch: string }> }>>;
    getFile(repoId: string, base: string, head: string, path: string): Promise<ServiceResult<{ patch: string }>>;
  };
  pullRequests: {
    list(repoId: string, state?: "open" | "closed" | "all"): Promise<ServiceResult<PullRequest[]>>;
    get(repoId: string, number: number): Promise<ServiceResult<PullRequest>>;
    create(repoId: string, input: { title: string; body: string; head: string; base: string }): Promise<ServiceResult<PullRequest>>;
    update(repoId: string, number: number, input: Partial<PullRequest>): Promise<ServiceResult<PullRequest>>;
    merge(repoId: string, number: number): Promise<ServiceResult<{ merged: boolean; sha: string }>>;
    requestReview(repoId: string, number: number, reviewers: string[]): Promise<ServiceResult<{ requested: boolean }>>;
    addComment(repoId: string, number: number, body: string): Promise<ServiceResult<{ commentId: string }>>;
    getDiff(repoId: string, number: number): Promise<ServiceResult<{ files: string[]; additions: number; deletions: number }>>;
  };
  issues: {
    list(repoId: string, state?: "open" | "closed" | "all"): Promise<ServiceResult<Issue[]>>;
    get(repoId: string, number: number): Promise<ServiceResult<Issue>>;
    create(repoId: string, input: { title: string; body: string; labels?: string[] }): Promise<ServiceResult<Issue>>;
    update(repoId: string, number: number, input: Partial<Issue>): Promise<ServiceResult<Issue>>;
    close(repoId: string, number: number): Promise<ServiceResult<{ closed: boolean }>>;
    reopen(repoId: string, number: number): Promise<ServiceResult<{ reopened: boolean }>>;
    assign(repoId: string, number: number, assignee: string): Promise<ServiceResult<{ assigned: boolean }>>;
    addLabel(repoId: string, number: number, label: string): Promise<ServiceResult<{ added: boolean }>>;
    removeLabel(repoId: string, number: number, label: string): Promise<ServiceResult<{ removed: boolean }>>;
  };
  devMissions: {
    list(projectId?: string, status?: DevMissionStatus): Promise<ServiceResult<DevMission[]>>;
    get(id: string): Promise<ServiceResult<DevMission>>;
    create(input: { title: string; objective: string; projectId?: string; repositoryIds: string[]; assignedAgentIds?: string[]; requiredSkillIds?: string[]; budgetUsd?: number; timeLimitMinutes?: number; approvalPolicy?: "always" | "sensitive-only" | "never" }): Promise<ServiceResult<DevMission>>;
    update(id: string, input: Partial<DevMission>): Promise<ServiceResult<DevMission>>;
    start(id: string): Promise<ServiceResult<{ runId: string; stage: DevMissionStage }>>;
    pause(id: string): Promise<ServiceResult<{ paused: boolean }>>;
    resume(id: string): Promise<ServiceResult<{ resumed: boolean }>>;
    cancel(id: string): Promise<ServiceResult<{ cancelled: boolean }>>;
    getStage(id: string): Promise<ServiceResult<{ stage: DevMissionStage; progress: number; evidence: EvidenceRef[] }>>;
    getEvidence(id: string): Promise<ServiceResult<EvidenceRef[]>>;
    getReport(id: string): Promise<ServiceResult<{ report: string; limitations: string[] }>>;
  };
  workspaces: {
    create(repoId: string, branch: string): Promise<ServiceResult<{ workspaceId: string; url: string }>>;
    get(id: string): Promise<ServiceResult<{ status: "provisioning" | "ready" | "error"; url?: string }>>;
    destroy(id: string): Promise<ServiceResult<{ destroyed: boolean }>>;
    list(): Promise<ServiceResult<Array<{ id: string; repoId: string; branch: string; status: string }>>>;
  };
  terminals: {
    create(input: { name: string; environmentId?: string; repositoryId?: string; projectId?: string }): Promise<ServiceResult<TerminalSession>>;
    list(): Promise<ServiceResult<TerminalSession[]>>;
    get(id: string): Promise<ServiceResult<TerminalSession>>;
    execute(id: string, command: string): Promise<ServiceResult<{ output: string; exitCode: number }>>;
    terminate(id: string): Promise<ServiceResult<{ terminated: boolean }>>;
    resize(id: string, cols: number, rows: number): Promise<ServiceResult<{ resized: boolean }>>;
  };
  tests: {
    run(input: { repoId: string; branch: string; suite?: string; kind?: string }): Promise<ServiceResult<{ runId: string; results: TestResult[] }>>;
    list(repoId: string, branch?: string): Promise<ServiceResult<TestResult[]>>;
    get(id: string): Promise<ServiceResult<TestResult>>;
    getLogs(id: string): Promise<ServiceResult<{ logs: string[] }>>;
  };
  builds: {
    run(input: { repoId: string; branch: string }): Promise<ServiceResult<{ buildId: string }>>;
    list(repoId: string, branch?: string): Promise<ServiceResult<BuildResult[]>>;
    get(id: string): Promise<ServiceResult<BuildResult>>;
    getLogs(id: string): Promise<ServiceResult<{ logs: string[] }>>;
  };
  previews: {
    create(input: { repoId: string; branch: string }): Promise<ServiceResult<{ previewId: string; url: string }>>;
    get(id: string): Promise<ServiceResult<{ status: "provisioning" | "ready" | "error"; url?: string }>>;
    destroy(id: string): Promise<ServiceResult<{ destroyed: boolean }>>;
    list(repoId: string): Promise<ServiceResult<Array<{ id: string; branch: string; url: string; status: string }>>>;
  };
  deployments: {
    list(projectId?: string, environment?: EnvironmentKind): Promise<ServiceResult<Deployment[]>>;
    get(id: string): Promise<ServiceResult<Deployment>>;
    deploy(input: { repoId: string; branch: string; environment: EnvironmentKind; provider: DeploymentProvider }): Promise<ServiceResult<Deployment>>;
    rollback(id: string): Promise<ServiceResult<Deployment>>;
    getHealth(id: string): Promise<ServiceResult<{ status: "healthy" | "degraded" | "unhealthy" | "unknown"; checks: Array<{ name: string; status: string }> }>>;
    getLogs(id: string): Promise<ServiceResult<{ logs: string[] }>>;
  };
  security: {
    scan(input: { repoId: string; branch: string }): Promise<ServiceResult<{ scanId: string; findings: ReviewFinding[] }>>;
    getFindings(scanId: string): Promise<ServiceResult<ReviewFinding[]>>;
    getReport(scanId: string): Promise<ServiceResult<{ summary: string; findings: ReviewFinding[] }>>;
  };
  recovery: {
    list(): Promise<ServiceResult<Array<{ id: string; type: string; status: string; createdAt: string }>>>;
    get(id: string): Promise<ServiceResult<{ status: string; steps: string[]; evidence: EvidenceRef[] }>>;
    execute(id: string): Promise<ServiceResult<{ executed: boolean; result: string }>>;
  };
  evidence: {
    collect(input: { missionId?: string; repoId?: string }): Promise<ServiceResult<{ refs: EvidenceRef[] }>>;
    get(ref: string): Promise<ServiceResult<{ kind: EvidenceKind; data: unknown }>>;
  };
}

export const services: OmniServices = {
  foundation: {
    session: () => foundationRequest("/auth/session", ownerSession),
    listProjects: () => foundationRequest("/projects", z.array(projectRow)),
    createProject: data => foundationRequest("/projects", projectRow, "POST", data),
    listMemory: projectId => foundationRequest("/memory" + (projectId ? "?projectId=" + encodeURIComponent(projectId) : ""), z.array(memoryRow)),
    createMemory: data => foundationRequest("/memory", memoryRow, "POST", data),
    updateMemory: (id, revision, data) => foundationRequest("/memory", memoryRow, "PATCH", {id, revision, data}),
    deleteMemory: (id, revision, projectId) => foundationRequest("/memory", z.object({deleted:z.literal(true)}).strict(), "DELETE", {id, revision, projectId}),
  },
  intelligence: {
    send: async ({ conversationId, message, modelId }) => {
      if (modelId) return pending("Chat uses the model set in your private engine, so a model cannot be chosen here yet. Nothing was sent.", ["model-gateway"]);
      if (message.content.length > PROMPT_LIMIT) return { ok: false, reason: "failed", message: `Messages can be up to ${PROMPT_LIMIT} characters, so nothing was sent.`, requires: [] };
      const result = await engineRequest("/conversations", chatConversation, "POST", { conversationId, requestId: message.id, prompt: message.content });
      if (!result.ok) return result;
      const turn = result.data.turns.find((item) => item.requestId === message.id);
      return turn?.answer ? { ok: true, data: answerMessage(turn, turn.answer, message.mode) } : { ok: false, reason: "failed", message: ENGINE_PROBLEMS["answer-unconfirmed"]![0], requires: [] };
    },
    compare: () => pending("The model gateway that compares models is not built yet.", ["model-gateway"]),
    status: () => engineRequest("/status", engineStatus),
    listConversations: () => engineRequest("/conversations", z.array(chatSummary)),
    getConversation: (id) => engineRequest("/conversations?id=" + encodeURIComponent(id), chatConversation),
    deleteConversation: (id) => engineRequest("/conversations", z.object({ deleted: z.literal(true) }), "DELETE", { id }),
  },
  connections: {
    test: () =>
      pending("Connections are tested from the server. That service is not built yet.", [
        "connection-gateway",
      ]),
    discoverModels: () =>
      pending("Model discovery runs on the server and is not built yet.", ["connection-gateway"]),
    verifyCapabilities: () =>
      pending("Capability verification runs on the server and is not built yet.", [
        "connection-gateway",
      ]),
    storeCredential: () =>
      pending("Keys can only be saved once the encrypted credential vault exists.", [
        "credential-vault",
        "sign-in",
      ]),
    rotateCredential: () =>
      pending("Keys are replaced inside the encrypted vault, which does not exist yet.", [
        "credential-vault",
        "sign-in",
      ]),
    revokeCredential: () =>
      pending("There is no stored key to revoke: the encrypted vault does not exist yet.", [
        "credential-vault",
        "sign-in",
      ]),
    startOAuth: () =>
      pending("Provider sign-in is completed on the server, which is not built yet.", [
        "connection-gateway",
        "credential-vault",
      ]),
    runCheck: (connection) =>
      pending(
        connection.protocol === "mcp-stdio" || connection.protocol === "companion"
          ? "This runs on your own computer and needs the desktop companion."
          : "Checks are made from the server so your key never reaches the browser. That service is not built yet.",
        connection.protocol === "mcp-stdio" || connection.protocol === "companion"
          ? ["desktop-companion"]
          : ["connection-gateway", "credential-vault"],
      ),
    discoverTools: () =>
      pending("Tool discovery runs on the server and is not built yet.", ["connection-gateway"]),
  },
  gateway: {
    route: () =>
      pending("The gateway that picks a provider and sends the request is not built yet.", [
        "model-gateway",
        "model-provider",
      ]),
  },
  packages: {
    inspectArchive: () =>
      pending("ZIP packages are unpacked and inspected in a server sandbox, not built yet.", [
        "package-inspector",
      ]),
    importFromGitHub: () =>
      pending("Importing from GitHub needs a GitHub connection and the package inspector.", [
        "github",
        "package-inspector",
      ]),
    activate: () =>
      pending("Skills and plugins become active once an agent runtime can load them.", [
        "agent-runtime",
      ]),
    searchCatalog: () =>
      pending("The skill and plugin marketplace index is not connected yet.", [
        "marketplace",
      ]),
    installFromCatalog: () =>
      pending("Marketplace installs go through the package inspector on the server.", [
        "marketplace",
        "package-inspector",
      ]),
    recordSkillUsage: () =>
      pending("Skill usage telemetry is collected by the agent runtime, not built yet.", [
        "agent-runtime",
      ]),
    computeSkillEffectiveness: () =>
      pending("Skill effectiveness scoring runs on usage data collected by the agent runtime.", [
        "agent-runtime",
      ]),
  },
  agentRuntime: {
    start: () =>
      pending("The agent runtime that executes AI employees is not built yet.", [
        "agent-runtime",
        "model-provider",
      ]),
    assignCapabilities: () =>
      pending("Capability assignments are enforced by the agent runtime, not built yet.", [
        "agent-runtime",
      ]),
    checkHealth: () =>
      pending("Agent health checks run on the agent runtime, not built yet.", [
        "agent-runtime",
      ]),
  },
  missions: {
    start: () =>
      pending("Missions run on execution workers, which are not connected yet.", [
        "execution-worker",
        "model-provider",
      ]),
  },
  media: {
    generate: () =>
      pending("No media provider is connected, so nothing was generated.", ["media-provider"]),
  },
  sessions: {
    pair: (kind) =>
      pending(
        kind === "browser"
          ? "Browser control needs a cloud browser or the desktop companion."
          : kind === "computer"
            ? "Computer control needs the desktop companion app, which does not exist yet."
            : "Phone control needs the mobile companion app, which does not exist yet.",
        [kind === "browser" ? "cloud-browser" : kind === "computer" ? "desktop-companion" : "mobile-companion"],
      ),
  },
  voice: {
    startConversation: () =>
      pending("Live voice conversation needs a speech-capable model provider.", [
        "model-provider",
        "model-gateway",
      ]),
  },
  /* ---------- Developer domain (Prompt 05) ---------- */
  repositories: {
    list: () =>
      pending("Repository listing requires GitHub connection and backend service.", [
        "github",
        "dev-runtime",
      ]),
    get: () =>
      pending("Repository details require GitHub connection and backend service.", [
        "github",
        "dev-runtime",
      ]),
    importFromGitHub: () =>
      pending("Repository import requires GitHub OAuth and backend service.", [
        "github",
        "dev-runtime",
      ]),
    sync: () =>
      pending("Repository sync requires GitHub connection and backend service.", [
        "github",
        "dev-runtime",
      ]),
    inspect: () =>
      pending("Repository inspection requires dev-runtime service.", [
        "dev-runtime",
        "github",
      ]),
    onboard: () =>
      pending("Repository onboarding requires dev-runtime service.", [
        "dev-runtime",
        "github",
      ]),
    assignAgents: () =>
      pending("Agent assignment requires agent-runtime service.", [
        "agent-runtime",
      ]),
    linkProject: () =>
      pending("Project linking requires storage service.", [
        "storage",
      ]),
  },
  files: {
    list: () =>
      pending("File listing requires GitHub connection and backend service.", [
        "github",
        "dev-runtime",
      ]),
    read: () =>
      pending("File reading requires GitHub connection and backend service.", [
        "github",
        "dev-runtime",
      ]),
    write: () =>
      pending("File writing requires GitHub connection and execution environment.", [
        "github",
        "execution-worker",
      ]),
    create: () =>
      pending("File creation requires GitHub connection and execution environment.", [
        "github",
        "execution-worker",
      ]),
    delete: () =>
      pending("File deletion requires GitHub connection and execution environment.", [
        "github",
        "execution-worker",
      ]),
    rename: () =>
      pending("File rename requires GitHub connection and execution environment.", [
        "github",
        "execution-worker",
      ]),
    search: () =>
      pending("Code search requires GitHub connection and backend service.", [
        "github",
        "dev-runtime",
      ]),
  },
  branches: {
    list: () =>
      pending("Branch listing requires GitHub connection.", ["github"]),
    create: () =>
      pending("Branch creation requires GitHub connection and execution environment.", [
        "github",
        "execution-worker",
      ]),
    switch: () =>
      pending("Branch switching requires GitHub connection.", ["github"]),
    delete: () =>
      pending("Branch deletion requires GitHub connection.", ["github"]),
    compare: () =>
      pending("Branch comparison requires GitHub connection and backend service.", [
        "github",
        "dev-runtime",
      ]),
  },
  commits: {
    list: () =>
      pending("Commit listing requires GitHub connection.", ["github"]),
    get: () =>
      pending("Commit details require GitHub connection.", ["github"]),
    diff: () =>
      pending("Commit diff requires GitHub connection.", ["github"]),
  },
  diffs: {
    get: () =>
      pending("Diff generation requires GitHub connection.", ["github"]),
    getFile: () =>
      pending("File diff requires GitHub connection.", ["github"]),
  },
  pullRequests: {
    list: () =>
      pending("PR listing requires GitHub connection.", ["github"]),
    get: () =>
      pending("PR details require GitHub connection.", ["github"]),
    create: () =>
      pending("PR creation requires GitHub connection and execution environment.", [
        "github",
        "execution-worker",
      ]),
    update: () =>
      pending("PR update requires GitHub connection.", ["github"]),
    merge: () =>
      pending("PR merge requires GitHub connection and approval.", [
        "github",
        "execution-worker",
      ]),
    requestReview: () =>
      pending("Review request requires GitHub connection.", ["github"]),
    addComment: () =>
      pending("Comment addition requires GitHub connection.", ["github"]),
    getDiff: () =>
      pending("PR diff requires GitHub connection.", ["github"]),
  },
  issues: {
    list: () =>
      pending("Issue listing requires GitHub connection.", ["github"]),
    get: () =>
      pending("Issue details require GitHub connection.", ["github"]),
    create: () =>
      pending("Issue creation requires GitHub connection.", ["github"]),
    update: () =>
      pending("Issue update requires GitHub connection.", ["github"]),
    close: () =>
      pending("Issue close requires GitHub connection.", ["github"]),
    reopen: () =>
      pending("Issue reopen requires GitHub connection.", ["github"]),
    assign: () =>
      pending("Issue assignment requires GitHub connection.", ["github"]),
    addLabel: () =>
      pending("Label addition requires GitHub connection.", ["github"]),
    removeLabel: () =>
      pending("Label removal requires GitHub connection.", ["github"]),
  },
  devMissions: {
    list: () =>
      pending("Mission listing requires dev-runtime service.", [
        "dev-runtime",
        "execution-worker",
      ]),
    get: () =>
      pending("Mission details require dev-runtime service.", [
        "dev-runtime",
      ]),
    create: () =>
      pending("Mission creation requires dev-runtime and agent-runtime services.", [
        "dev-runtime",
        "agent-runtime",
        "model-provider",
      ]),
    update: () =>
      pending("Mission update requires dev-runtime service.", ["dev-runtime"]),
    start: () =>
      pending("Mission start requires execution-worker and model-provider.", [
        "execution-worker",
        "model-provider",
      ]),
    pause: () =>
      pending("Mission pause requires dev-runtime service.", ["dev-runtime"]),
    resume: () =>
      pending("Mission resume requires dev-runtime service.", ["dev-runtime"]),
    cancel: () =>
      pending("Mission cancel requires dev-runtime service.", ["dev-runtime"]),
    getStage: () =>
      pending("Stage tracking requires dev-runtime service.", ["dev-runtime"]),
    getEvidence: () =>
      pending("Evidence collection requires dev-runtime service.", ["dev-runtime"]),
    getReport: () =>
      pending("Report generation requires dev-runtime service.", ["dev-runtime"]),
  },
  workspaces: {
    create: () =>
      pending("Workspace creation requires dev-runtime and execution-worker.", [
        "dev-runtime",
        "execution-worker",
      ]),
    get: () =>
      pending("Workspace status requires dev-runtime service.", ["dev-runtime"]),
    destroy: () =>
      pending("Workspace destruction requires dev-runtime service.", ["dev-runtime"]),
    list: () =>
      pending("Workspace listing requires dev-runtime service.", ["dev-runtime"]),
  },
  terminals: {
    create: () =>
      pending("Terminal creation requires terminal-session and execution-worker.", [
        "terminal-session",
        "execution-worker",
      ]),
    list: () =>
      pending("Terminal listing requires terminal-session service.", ["terminal-session"]),
    get: () =>
      pending("Terminal details require terminal-session service.", ["terminal-session"]),
    execute: () =>
      pending("Command execution requires terminal-session and execution-worker.", [
        "terminal-session",
        "execution-worker",
      ]),
    terminate: () =>
      pending("Terminal termination requires terminal-session service.", ["terminal-session"]),
    resize: () =>
      pending("Terminal resize requires terminal-session service.", ["terminal-session"]),
  },
  tests: {
    run: () =>
      pending("Test execution requires execution-worker and ci-pipeline.", [
        "execution-worker",
        "ci-pipeline",
      ]),
    list: () =>
      pending("Test listing requires dev-runtime service.", ["dev-runtime"]),
    get: () =>
      pending("Test details require dev-runtime service.", ["dev-runtime"]),
    getLogs: () =>
      pending("Test logs require dev-runtime service.", ["dev-runtime"]),
  },
  builds: {
    run: () =>
      pending("Build execution requires execution-worker and ci-pipeline.", [
        "execution-worker",
        "ci-pipeline",
      ]),
    list: () =>
      pending("Build listing requires dev-runtime service.", ["dev-runtime"]),
    get: () =>
      pending("Build details require dev-runtime service.", ["dev-runtime"]),
    getLogs: () =>
      pending("Build logs require dev-runtime service.", ["dev-runtime"]),
  },
  previews: {
    create: () =>
      pending("Preview creation requires preview-hosting and execution-worker.", [
        "preview-hosting",
        "execution-worker",
      ]),
    get: () =>
      pending("Preview status requires preview-hosting service.", ["preview-hosting"]),
    destroy: () =>
      pending("Preview destruction requires preview-hosting service.", ["preview-hosting"]),
    list: () =>
      pending("Preview listing requires preview-hosting service.", ["preview-hosting"]),
  },
  deployments: {
    list: () =>
      pending("Deployment listing requires hosting connection.", ["hosting"]),
    get: () =>
      pending("Deployment details require hosting connection.", ["hosting"]),
    deploy: () =>
      pending("Deployment requires hosting, github and execution-worker.", [
        "hosting",
        "github",
        "execution-worker",
      ]),
    rollback: () =>
      pending("Rollback requires hosting connection and approval.", [
        "hosting",
        "execution-worker",
      ]),
    getHealth: () =>
      pending("Health checks require hosting connection.", ["hosting"]),
    getLogs: () =>
      pending("Deployment logs require hosting connection.", ["hosting"]),
  },
  security: {
    scan: () =>
      pending("Security scanning requires dev-runtime and execution-worker.", [
        "dev-runtime",
        "execution-worker",
      ]),
    getFindings: () =>
      pending("Findings retrieval requires dev-runtime service.", ["dev-runtime"]),
    getReport: () =>
      pending("Report generation requires dev-runtime service.", ["dev-runtime"]),
  },
  recovery: {
    list: () =>
      pending("Recovery listing requires dev-runtime service.", ["dev-runtime"]),
    get: () =>
      pending("Recovery details require dev-runtime service.", ["dev-runtime"]),
    execute: () =>
      pending("Recovery execution requires dev-runtime and execution-worker.", [
        "dev-runtime",
        "execution-worker",
      ]),
  },
  evidence: {
    collect: () =>
      pending("Evidence collection requires dev-runtime service.", ["dev-runtime"]),
    get: () =>
      pending("Evidence retrieval requires dev-runtime service.", ["dev-runtime"]),
  },
};
