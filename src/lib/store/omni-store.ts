import { create } from "zustand";
import { persist } from "zustand/middleware";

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
  Bug,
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
import { DEMO_COLLECTIONS } from "./demo-collections";

export interface Collections {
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
}

export function emptyCollections(): Collections {
  return {
    projects: [],
    chats: [],
    artifacts: [],
    files: [],
    tasks: [],
    approvals: [],
    notifications: [],
    audit: [],
    connectors: [],
    connections: [],
    credentials: [],
    models: [],
    agents: [],
    skills: [],
    tools: [],
    automations: [],
    environments: [],
    contexts: [],
    knowledge: [],
    routines: [],
    plans: [],
    catalog: [],
    skillUsage: [],
    agentBindings: [],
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
    repositories: [],
    branches: [],
    commits: [],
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
}

type CollectionKey = keyof Collections;
type Item = { id: string };

/** Collections whose entries are keyed by `id`. */
export type IdentifiableCollectionKey = Exclude<CollectionKey, "archEdges" | "commits">;

interface OmniState {
  collections: Collections;
  selectedProjectId: string | null;
  hydrated: boolean;
  add: <K extends CollectionKey>(key: K, item: Collections[K][number]) => void;
  patch: <K extends CollectionKey>(key: K, id: string, patch: Partial<Collections[K][number]>) => void;
  remove: <K extends CollectionKey>(key: K, id: string) => void;
  loadDemoData: () => void;
  reset: () => void;
}

export const useOmniStore = create<OmniState>()(
  persist(
    (set, get) => ({
      collections: emptyCollections(),
      selectedProjectId: null,
      hydrated: false,
      add: (key, item) =>
        set((s) => ({ collections: { ...s.collections, [key]: [...s.collections[key], item] } })),
      patch: (key, id, patch) =>
        set((s) => ({
          collections: {
            ...s.collections,
            [key]: s.collections[key].map((x) =>
              (x as Item).id === id ? ({ ...(x as Item), ...patch } as never) : x,
            ),
          },
        })),
      remove: (key, id) =>
        set((s) => ({
          collections: {
            ...s.collections,
            [key]: s.collections[key].filter((x) => (x as Item).id !== id),
          },
        })),
      loadDemoData: () => {
        const current = get().collections;
        const hasData = Object.values(current).some((arr) => arr.length > 0);
        if (hasData) return;
        set((s) => ({
          collections: {
            ...s.collections,
            ...DEMO_COLLECTIONS,
          },
        }));
      },
      reset: () => set({ collections: emptyCollections(), selectedProjectId: null }),
    }),
    {
      name: "omni-store",
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);

/** Read a collection for the current project (falls back to all records when ids are project-scoped). */
export function useCollection<K extends CollectionKey>(key: K): Collections[K] {
  const all = useOmniStore((s) => s.collections[key]);
  const projectId = useOmniStore((s) => s.selectedProjectId);
  return all.filter((x) => {
    const p = (x as { projectId?: string | null }).projectId;
    return !p || p === projectId;
  }) as Collections[K];
}
