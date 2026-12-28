import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Bug,
  CheckCircle2,
  Circle,
  Code2,
  ExternalLink,
  FileCode2,
  FileText,
  FolderGit2,
  GitPullRequest,
  HardDrive,
  Layers,
  ListChecks,
  Package,
  Plus,
  Rocket,
  Search,
  Server,
  Settings,
  Sparkles,
  Target,
  Terminal,
  TestTubeDiagonal,
  X,
  Brain,
} from "lucide-react";
import { EmptyState, explainUnavailable, Field, formatWhen, OriginTag, Panel, StatusBadge, Tag } from "@/components/omni/primitives";
import { SectionLink } from "@/components/omni/section-link";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ScreenHeader } from "@/features/generic/screen-header";
import { services } from "@/lib/api/client";
import type {
  ArchComponent,
  Deployment,
  DevMission,
  EnvironmentKind,
  ExecutionEnvironment,
  Issue,
  PullRequest,
  Repository,
  SecurityFinding,
  Terminal as TerminalSession,
  TestRun,
  Workspace,
} from "@/lib/contracts";
import { useCollection } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

interface Props {
  section: { id: string; name: string; description: string };
}

export function DeveloperOverview({ section }: Props) {
  const repos = useCollection("repositories");
  const missions = useCollection("devMissions");
  const deployments = useCollection("deployments");
  const tests = useCollection("tests");
  const issues = useCollection("issues");

  const activeMissions = missions.filter((m) => m.status === "running" || m.status === "queued");
  const failedTests = tests.filter((t) => t.status === "failed");
  const openIssues = issues.filter((i) => i.status === "open");
  const recentDeploys = deployments.slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Panel title="Repositories" aside={<span className="text-2xl font-bold">{repos.length}</span>}>
          <div className="flex flex-col gap-1">
            {repos.slice(0, 3).map((r) => (
              <div key={r.id} className="flex items-center gap-2 text-sm">
                <FolderGit2 className="size-4 text-muted-foreground" />
                <span className="truncate">{r.name}</span>
              </div>
            ))}
            {repos.length === 0 && <EmptyState title="No repositories" description="Connect a Git provider to see repositories." />}
          </div>
        </Panel>
        <Panel title="Active missions" aside={<span className="text-2xl font-bold">{activeMissions.length}</span>}>
          <div className="flex flex-col gap-1">
            {activeMissions.slice(0, 3).map((m) => (
              <div key={m.id} className="flex items-center gap-2 text-sm">
                <Target className="size-4 text-muted-foreground" />
                <span className="truncate">{m.title}</span>
              </div>
            ))}
            {activeMissions.length === 0 && <EmptyState title="No active missions" description="Start a development mission to see progress." />}
          </div>
        </Panel>
        <Panel title="Test status" aside={<span className="text-2xl font-bold">{failedTests.length}</span>}>
          <div className="flex flex-col gap-1">
            {failedTests.slice(0, 3).map((t) => (
              <div key={t.id} className="flex items-center gap-2 text-sm">
                <TestTubeDiagonal className="size-4 text-destructive" />
                <span className="truncate">{t.name}</span>
              </div>
            ))}
            {failedTests.length === 0 && <div className="text-sm text-muted-foreground">All tests passing</div>}
          </div>
        </Panel>
        <Panel title="Open issues" aside={<span className="text-2xl font-bold">{openIssues.length}</span>}>
          <div className="flex flex-col gap-1">
            {openIssues.slice(0, 3).map((i) => (
              <div key={i.id} className="flex items-center gap-2 text-sm">
                <Circle className="size-4 text-muted-foreground" />
                <span className="truncate">{i.title}</span>
              </div>
            ))}
            {openIssues.length === 0 && <div className="text-sm text-muted-foreground">No open issues</div>}
          </div>
        </Panel>
      </div>
      <Panel title="Recent deployments">
        <div className="flex flex-col gap-2">
          {recentDeploys.map((d) => (
            <div key={d.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
              <div className="flex items-center gap-2">
                <Rocket className="size-4 text-muted-foreground" />
                <span>{d.environment}</span>
              </div>
              <Tag tone={d.status === "success" ? "live" : d.status === "failed" ? "attention" : "unknown"}>{d.status}</Tag>
            </div>
          ))}
          {recentDeploys.length === 0 && <EmptyState title="No deployments" description="Deployments will appear here once configured." />}
        </div>
      </Panel>
    </div>
  );
}

export function DeveloperRepositories({ section }: Props) {
  const repos = useCollection("repositories");
  const [selected, setSelected] = useState<Repository | null>(repos[0] ?? null);
  const branches = useCollection("branches");
  const commits = useCollection("commits");

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel title="Repositories">
          <div className="flex flex-col gap-1">
            {repos.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelected(r)}
                className={cn("rounded-md px-3 py-2 text-left text-sm", selected?.id === r.id ? "bg-accent" : "hover:bg-muted")}
              >
                <div className="font-medium">{r.name}</div>
                <div className="text-xs text-muted-foreground">{r.defaultBranch} · {r.status}</div>
              </button>
            ))}
            {repos.length === 0 && <EmptyState title="No repositories" description="Connect a Git provider to see repositories." />}
          </div>
        </Panel>
        <div className="flex flex-col gap-4">
          {selected ? (
            <>
              <Panel title={selected.name} aside={<Tag tone={selected.status === "connected" ? "live" : "attention"}>{selected.status}</Tag>}>
                <p className="text-sm text-muted-foreground">{selected.description}</p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={async () => {
                    const result = await services.repositories.sync(selected.id);
                    explainUnavailable(result, "Sync");
                  }}>
                    <RefreshCcw className="size-4" />Sync
                  </Button>
                  <Button size="sm" variant="outline" onClick={async () => {
                    const result = await services.repositories.inspect(selected.id);
                    explainUnavailable(result, "Inspect");
                  }}>
                    Inspect
                  </Button>
                </div>
              </Panel>
              <Panel title="Branches">
                <div className="flex flex-col gap-2">
                  {branches.filter((b) => b.repositoryId === selected.id).map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                      <div className="flex items-center gap-2">
                        <GitBranch className="size-4 text-muted-foreground" />
                        <span>{b.name}</span>
                        {b.isDefault && <Tag tone="outline">default</Tag>}
                      </div>
                      <span className="text-xs text-muted-foreground">{b.aheadBy} ahead · {b.behindBy} behind</span>
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel title="Recent commits">
                <div className="flex flex-col gap-2">
                  {commits.slice(0, 10).map((c) => (
                    <div key={c.sha} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                      <div>
                        <div className="font-medium">{c.message}</div>
                        <div className="text-xs text-muted-foreground">{c.author} · {formatWhen(c.date)}</div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>+{c.additions}</span>
                        <span>-{c.deletions}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </>
          ) : (
            <EmptyState title="Select a repository" description="Choose a repository to view details." />
          )}
        </div>
      </div>
    </div>
  );
}

export function CodingStudio({ section }: Props) {
  const repos = useCollection("repositories");
  const [selectedRepo, setSelectedRepo] = useState<Repository | null>(repos[0] ?? null);
  const [activeFile, setActiveFile] = useState<string>("src/App.tsx");
  const [code, setCode] = useState(`// Coding Studio\n// Select a file to edit\n\nexport function App() {\n  return <div>Hello</div>;\n}\n`);

  const files = [
    { path: "src/App.tsx", language: "typescript" },
    { path: "src/index.ts", language: "typescript" },
    { path: "src/components/Button.tsx", language: "typescript" },
    { path: "src/styles.css", language: "css" },
    { path: "package.json", language: "json" },
    { path: "README.md", language: "markdown" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 lg:grid-cols-[280px_1fr_280px]">
        <Panel title="Files">
          <div className="flex flex-col gap-1">
            {files.map((f) => (
              <button
                key={f.path}
                onClick={() => setActiveFile(f.path)}
                className={cn("rounded-md px-3 py-2 text-left text-sm font-mono", activeFile === f.path ? "bg-accent" : "hover:bg-muted")}
              >
                {f.path}
              </button>
            ))}
          </div>
        </Panel>
        <Panel title={activeFile} aside={<div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={async () => {
            const result = await services.files.read(selectedRepo?.id ?? "", activeFile);
            explainUnavailable(result, "Read file");
          }}>Read</Button>
          <Button size="sm" onClick={async () => {
            const result = await services.files.write(selectedRepo?.id ?? "", activeFile, code);
            explainUnavailable(result, "Save");
          }}>Save</Button>
        </div>}>
          <Textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="min-h-[400px] font-mono text-sm"
            spellCheck={false}
          />
        </Panel>
        <Panel title="AI Assistant">
          <div className="flex flex-col gap-3">
            <div className="rounded-md bg-muted p-3 text-sm">
              <p className="text-muted-foreground">Ask AI to help with this file:</p>
              <ul className="mt-2 flex flex-col gap-1">
                <li>• Explain this code</li>
                <li>• Suggest improvements</li>
                <li>• Generate tests</li>
                <li>• Refactor</li>
              </ul>
            </div>
            <Button size="sm" variant="outline" onClick={async () => {
              const result = await services.intelligence.send({
                conversationId: "coding-studio",
                message: { id: "msg-1", role: "user", content: `Help me with ${activeFile}`, attachments: [], mode: "code", at: new Date().toISOString() },
                modelId: null,
              });
              explainUnavailable(result, "AI assistant");
            }}>
              <Sparkles className="size-4" />Ask AI
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function DevelopmentMissions({ section }: Props) {
  const missions = useCollection("devMissions");
  const [filter, setFilter] = useState<"all" | "active" | "completed" | "failed">("all");

  const filtered = missions.filter((m) => {
    if (filter === "all") return true;
    if (filter === "active") return m.status === "running" || m.status === "queued" || m.status === "waiting-approval";
    if (filter === "completed") return m.status === "completed";
    if (filter === "failed") return m.status === "failed";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "active", "completed", "failed"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.devMissions.create({ title: "New mission", description: "", status: "draft" });
          explainUnavailable(result, "Create mission");
        }}>
          <Plus className="size-4" />New mission
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((m) => (
          <Panel key={m.id} title={m.title} aside={<Tag tone={m.status === "completed" ? "live" : m.status === "failed" ? "attention" : "unknown"}>{m.status}</Tag>}>
            <p className="text-sm text-muted-foreground">{m.description}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>{formatWhen(m.createdAt)}</span>
              <span>{m.steps?.length ?? 0} steps</span>
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No missions" description="Create a development mission to get started." />}
      </div>
    </div>
  );
}

export function CodeReview({ section }: Props) {
  const pullRequests = useCollection("pullRequests");
  const [selected, setSelected] = useState<PullRequest | null>(pullRequests[0] ?? null);

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel title="Pull requests">
          <div className="flex flex-col gap-1">
            {pullRequests.map((pr) => (
              <button
                key={pr.id}
                onClick={() => setSelected(pr)}
                className={cn("rounded-md px-3 py-2 text-left text-sm", selected?.id === pr.id ? "bg-accent" : "hover:bg-muted")}
              >
                <div className="font-medium">#{pr.number} {pr.title}</div>
                <div className="text-xs text-muted-foreground">{pr.status} · {pr.author}</div>
              </button>
            ))}
            {pullRequests.length === 0 && <EmptyState title="No pull requests" description="Pull requests will appear here once connected." />}
          </div>
        </Panel>
        <div className="flex flex-col gap-4">
          {selected ? (
            <>
              <Panel title={`PR #${selected.number}: ${selected.title}`} aside={<Tag tone={selected.status === "open" ? "live" : "unknown"}>{selected.status}</Tag>}>
                <p className="text-sm text-muted-foreground">{selected.description}</p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={async () => {
                    const result = await services.pullRequests.review(selected.id);
                    explainUnavailable(result, "Review");
                  }}>
                    <FileSearch className="size-4" />AI Review
                  </Button>
                  <Button size="sm" variant="outline" onClick={async () => {
                    const result = await services.pullRequests.merge(selected.id);
                    explainUnavailable(result, "Merge");
                  }}>
                    Merge
                  </Button>
                </div>
              </Panel>
              <Panel title="Files changed">
                <EmptyState title="No files" description="File diffs require the repository connection." />
              </Panel>
              <Panel title="Comments">
                <EmptyState title="No comments" description="Comments will appear here." />
              </Panel>
            </>
          ) : (
            <EmptyState title="Select a pull request" description="Choose a PR to review." />
          )}
        </div>
      </div>
    </div>
  );
}

export function TestingLab({ section }: Props) {
  const tests = useCollection("tests");
  const builds = useCollection("builds");
  const [filter, setFilter] = useState<"all" | "passed" | "failed" | "running">("all");

  const filtered = tests.filter((t) => {
    if (filter === "all") return true;
    if (filter === "passed") return t.status === "passed";
    if (filter === "failed") return t.status === "failed";
    if (filter === "running") return t.status === "running";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "passed", "failed", "running"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.tests.run({ suite: "all" });
          explainUnavailable(result, "Run tests");
        }}>
          <Play className="size-4" />Run tests
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((t) => (
          <Panel key={t.id} title={t.name} aside={<Tag tone={t.status === "passed" ? "live" : t.status === "failed" ? "attention" : "unknown"}>{t.status}</Tag>}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{t.suite}</span>
              <span>{t.duration}ms</span>
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No tests" description="Run tests to see results." />}
      </div>
    </div>
  );
}

export function BugIntelligence({ section }: Props) {
  const issues = useCollection("issues");
  const [filter, setFilter] = useState<"all" | "open" | "closed">("all");

  const filtered = issues.filter((i) => {
    if (filter === "all") return true;
    if (filter === "open") return i.status === "open";
    if (filter === "closed") return i.status === "closed";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "open", "closed"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((i) => (
          <Panel key={i.id} title={i.title} aside={<Tag tone={i.severity === "critical" ? "attention" : i.severity === "high" ? "attention" : "unknown"}>{i.severity}</Tag>}>
            <p className="text-sm text-muted-foreground">{i.description}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>{i.labels?.join(", ")}</span>
              <span>{formatWhen(i.createdAt)}</span>
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No issues" description="Issues will appear here once connected." />}
      </div>
    </div>
  );
}

export function Deployments({ section }: Props) {
  const deployments = useCollection("deployments");
  const [filter, setFilter] = useState<"all" | "success" | "failed" | "pending">("all");

  const filtered = deployments.filter((d) => {
    if (filter === "all") return true;
    if (filter === "success") return d.status === "success";
    if (filter === "failed") return d.status === "failed";
    if (filter === "pending") return d.status === "pending" || d.status === "building";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "success", "failed", "pending"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.deployments.create({ environment: "production" });
          explainUnavailable(result, "Deploy");
        }}>
          <Rocket className="size-4" />Deploy
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((d) => (
          <Panel key={d.id} title={`${d.environment} — ${d.commit}`} aside={<Tag tone={d.status === "success" ? "live" : d.status === "failed" ? "attention" : "unknown"}>{d.status}</Tag>}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{d.deployedBy}</span>
              <span>{formatWhen(d.createdAt)}</span>
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No deployments" description="Deployments will appear here once configured." />}
      </div>
    </div>
  );
}

export function TerminalSessions({ section }: Props) {
  const terminals = useCollection("terminals");
  const [selected, setSelected] = useState<TerminalSession | null>(terminals[0] ?? null);

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Panel title="Sessions" aside={<Button size="sm" variant="outline" onClick={async () => {
          const result = await services.terminals.create({ name: "New terminal" });
          explainUnavailable(result, "Create terminal");
        }}><Plus className="size-4" />New</Button>}>
          <div className="flex flex-col gap-1">
            {terminals.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelected(t)}
                className={cn("rounded-md px-3 py-2 text-left text-sm", selected?.id === t.id ? "bg-accent" : "hover:bg-muted")}
              >
                <div className="font-medium">{t.name}</div>
                <div className="text-xs text-muted-foreground">{t.status}</div>
              </button>
            ))}
            {terminals.length === 0 && <EmptyState title="No terminals" description="Create a terminal session to get started." />}
          </div>
        </Panel>
        <Panel title={selected?.name ?? "Select a session"}>
          {selected ? (
            <div className="flex flex-col gap-4">
              <div className="rounded-md bg-muted p-4 font-mono text-sm">
                <div className="text-muted-foreground">$ {selected.command ?? "bash"}</div>
                <div className="mt-2 text-muted-foreground">Terminal output will appear here…</div>
              </div>
              <div className="flex gap-2">
                <Input placeholder="Enter command…" className="font-mono" />
                <Button size="sm" onClick={async () => {
                  const result = await services.terminals.exec(selected.id, "");
                  explainUnavailable(result, "Execute");
                }}>Run</Button>
              </div>
            </div>
          ) : (
            <EmptyState title="Select a session" description="Choose a terminal session to interact with." />
          )}
        </Panel>
      </div>
    </div>
  );
}

export function ExecutionEnvironments({ section }: Props) {
  const environments = useCollection("environments");
  const [filter, setFilter] = useState<"all" | "cloud" | "local" | "container">("all");

  const filtered = environments.filter((e) => {
    if (filter === "all") return true;
    if (filter === "cloud") return e.kind === "cloud";
    if (filter === "local") return e.kind === "local";
    if (filter === "container") return e.kind === "container";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "cloud", "local", "container"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.environments.create({ name: "New environment", kind: "cloud" });
          explainUnavailable(result, "Create environment");
        }}>
          <Plus className="size-4" />New
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((e) => (
          <Panel key={e.id} title={e.name} aside={<Tag tone={e.status === "online" ? "live" : "attention"}>{e.status}</Tag>}>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center gap-2">
                <Server className="size-4 text-muted-foreground" />
                <span>{e.kind}</span>
              </div>
              {e.region && <div className="text-xs text-muted-foreground">Region: {e.region}</div>}
              {e.resources && (
                <div className="text-xs text-muted-foreground">
                  {e.resources.cpu} CPU · {e.resources.memoryGb}GB RAM · {e.resources.diskGb}GB disk
                </div>
              )}
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No environments" description="Create an execution environment to get started." />}
      </div>
    </div>
  );
}

export function SoftwareFactory({ section }: Props) {
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <Panel title="Generate software">
        <div className="flex flex-col gap-4">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the software you want to build…"
            rows={6}
          />
          <div className="flex gap-2">
            <Button
              onClick={async () => {
                setGenerating(true);
                const result = await services.devMissions.create({
                  title: prompt || "Untitled project",
                  description: prompt,
                  status: "draft",
                });
                explainUnavailable(result, "Generate");
                setGenerating(false);
              }}
              disabled={generating}
            >
              {generating ? "Generating…" : "Generate"}
            </Button>
            <Button variant="outline" onClick={() => setPrompt("")}>Clear</Button>
          </div>
        </div>
      </Panel>
      <Panel title="Templates">
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { name: "Web app", description: "React + TypeScript" },
            { name: "API", description: "Node.js + Express" },
            { name: "CLI tool", description: "Go or Rust" },
            { name: "Mobile app", description: "React Native" },
            { name: "Data pipeline", description: "Python + Airflow" },
            { name: "Microservice", description: "Docker + Kubernetes" },
          ].map((t) => (
            <button
              key={t.name}
              onClick={() => setPrompt(`Create a ${t.name}: ${t.description}`)}
              className="rounded-md border p-4 text-left hover:bg-muted"
            >
              <div className="font-medium">{t.name}</div>
              <div className="text-sm text-muted-foreground">{t.description}</div>
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export function ArchitectureExplorer({ section }: Props) {
  const nodes = useCollection("architectureNodes");
  const edges = useCollection("architectureEdges");
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel title="Architecture graph">
          <div className="flex min-h-[400px] items-center justify-center rounded-md border bg-muted/30">
            {nodes.length === 0 ? (
              <EmptyState title="No architecture data" description="Connect a repository to visualize architecture." />
            ) : (
              <div className="text-sm text-muted-foreground">Graph visualization requires the architecture backend.</div>
            )}
          </div>
        </Panel>
        <Panel title="Details">
          {selected ? (
            <div className="flex flex-col gap-2 text-sm">
              <div className="font-medium">{selected}</div>
              <div className="text-muted-foreground">Component details will appear here.</div>
            </div>
          ) : (
            <EmptyState title="Select a component" description="Click a node in the graph to see details." />
          )}
        </Panel>
      </div>
    </div>
  );
}

export function PullRequests({ section }: Props) {
  const pullRequests = useCollection("pullRequests");
  const [filter, setFilter] = useState<"all" | "open" | "merged" | "closed">("all");

  const filtered = pullRequests.filter((pr) => {
    if (filter === "all") return true;
    if (filter === "open") return pr.status === "open";
    if (filter === "merged") return pr.status === "merged";
    if (filter === "closed") return pr.status === "closed";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "open", "merged", "closed"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((pr) => (
          <Panel key={pr.id} title={`#${pr.number} ${pr.title}`} aside={<Tag tone={pr.status === "open" ? "live" : "unknown"}>{pr.status}</Tag>}>
            <p className="text-sm text-muted-foreground">{pr.description}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>{pr.author}</span>
              <span>{formatWhen(pr.createdAt)}</span>
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No pull requests" description="Pull requests will appear here once connected." />}
      </div>
    </div>
  );
}

export function Issues({ section }: Props) {
  const issues = useCollection("issues");
  const [filter, setFilter] = useState<"all" | "open" | "closed">("all");

  const filtered = issues.filter((i) => {
    if (filter === "all") return true;
    if (filter === "open") return i.status === "open";
    if (filter === "closed") return i.status === "closed";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "open", "closed"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.issues.create({ title: "New issue", description: "" });
          explainUnavailable(result, "Create issue");
        }}>
          <Plus className="size-4" />New issue
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((i) => (
          <Panel key={i.id} title={i.title} aside={<Tag tone={i.severity === "critical" ? "attention" : "unknown"}>{i.severity}</Tag>}>
            <p className="text-sm text-muted-foreground">{i.description}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>{i.labels?.join(", ")}</span>
              <span>{formatWhen(i.createdAt)}</span>
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No issues" description="Issues will appear here once connected." />}
      </div>
    </div>
  );
}

export function DeveloperEnvironments({ section }: Props) {
  const environments = useCollection("environments");
  const [selected, setSelected] = useState<ExecutionEnvironment | null>(environments[0] ?? null);

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Panel title="Environments">
          <div className="flex flex-col gap-1">
            {environments.map((e) => (
              <button
                key={e.id}
                onClick={() => setSelected(e)}
                className={cn("rounded-md px-3 py-2 text-left text-sm", selected?.id === e.id ? "bg-accent" : "hover:bg-muted")}
              >
                <div className="font-medium">{e.name}</div>
                <div className="text-xs text-muted-foreground">{e.kind} · {e.status}</div>
              </button>
            ))}
            {environments.length === 0 && <EmptyState title="No environments" description="Create an environment to get started." />}
          </div>
        </Panel>
        <Panel title={selected?.name ?? "Select an environment"}>
          {selected ? (
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="text-sm font-medium">Kind</div>
                  <div className="text-sm text-muted-foreground">{selected.kind}</div>
                </div>
                <div>
                  <div className="text-sm font-medium">Status</div>
                  <Tag tone={selected.status === "online" ? "live" : "attention"}>{selected.status}</Tag>
                </div>
                {selected.region && (
                  <div>
                    <div className="text-sm font-medium">Region</div>
                    <div className="text-sm text-muted-foreground">{selected.region}</div>
                  </div>
                )}
                {selected.resources && (
                  <div>
                    <div className="text-sm font-medium">Resources</div>
                    <div className="text-sm text-muted-foreground">
                      {selected.resources.cpu} CPU · {selected.resources.memoryGb}GB · {selected.resources.diskGb}GB
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={async () => {
                  const result = await services.environments.start(selected.id);
                  explainUnavailable(result, "Start");
                }}>Start</Button>
                <Button size="sm" variant="outline" onClick={async () => {
                  const result = await services.environments.stop(selected.id);
                  explainUnavailable(result, "Stop");
                }}>Stop</Button>
                <Button size="sm" variant="outline" onClick={async () => {
                  const result = await services.environments.delete(selected.id);
                  explainUnavailable(result, "Delete");
                }}>Delete</Button>
              </div>
            </div>
          ) : (
            <EmptyState title="Select an environment" description="Choose an environment to manage." />
          )}
        </Panel>
      </div>
    </div>
  );
}

export function RecoveryCenter({ section }: Props) {
  const recoveryPoints = useCollection("recoveryPoints");
  const [filter, setFilter] = useState<"all" | "available" | "in-progress">("all");

  const filtered = recoveryPoints.filter((r) => {
    if (filter === "all") return true;
    if (filter === "available") return r.status === "available";
    if (filter === "in-progress") return r.status === "in-progress";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "available", "in-progress"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.recovery.create({ name: "New recovery point" });
          explainUnavailable(result, "Create recovery point");
        }}>
          <Plus className="size-4" />New
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((r) => (
          <Panel key={r.id} title={r.name} aside={<Tag tone={r.status === "available" ? "live" : "unknown"}>{r.status}</Tag>}>
            <p className="text-sm text-muted-foreground">{r.description}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>{r.type}</span>
              <span>{formatWhen(r.createdAt)}</span>
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No recovery points" description="Create a recovery point to enable rollback." />}
      </div>
    </div>
  );
}

export function CommercialReadiness({ section }: Props) {
  const deployments = useCollection("deployments");
  const tests = useCollection("tests");
  const securityFindings = useCollection("securityFindings");

  const passedTests = tests.filter((t) => t.status === "passed").length;
  const failedTests = tests.filter((t) => t.status === "failed").length;
  const criticalFindings = securityFindings.filter((s) => s.severity === "critical").length;
  const prodDeploys = deployments.filter((d) => d.environment === "production" && d.status === "success").length;

  const score = Math.max(0, Math.min(100,
    (passedTests / Math.max(1, tests.length)) * 40 +
    (prodDeploys > 0 ? 30 : 0) +
    (criticalFindings === 0 ? 20 : 0) +
    (failedTests === 0 ? 10 : 0)
  ));

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Panel title="Overall score" aside={<span className="text-3xl font-bold">{score}%</span>}>
          <div className="text-sm text-muted-foreground">Commercial readiness</div>
        </Panel>
        <Panel title="Tests" aside={<span className="text-2xl font-bold">{passedTests}/{tests.length}</span>}>
          <div className="text-sm text-muted-foreground">{failedTests} failed</div>
        </Panel>
        <Panel title="Deployments" aside={<span className="text-2xl font-bold">{prodDeploys}</span>}>
          <div className="text-sm text-muted-foreground">Production deployments</div>
        </Panel>
        <Panel title="Security" aside={<span className="text-2xl font-bold">{criticalFindings}</span>}>
          <div className="text-sm text-muted-foreground">Critical findings</div>
        </Panel>
      </div>
      <Panel title="Checklist">
        <div className="flex flex-col gap-2">
          {[
            { label: "All tests passing", done: failedTests === 0 },
            { label: "Production deployment exists", done: prodDeploys > 0 },
            { label: "No critical security findings", done: criticalFindings === 0 },
            { label: "Documentation complete", done: false },
            { label: "Monitoring configured", done: false },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <CheckCircle2 className={cn("size-4", item.done ? "text-green-500" : "text-muted-foreground")} />
              <span className={item.done ? "" : "text-muted-foreground"}>{item.label}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export function DevelopmentActivity({ section }: Props) {
  const activity = useCollection("activity");
  const [filter, setFilter] = useState<"all" | "mission" | "tool" | "approval" | "error">("all");

  const filtered = activity.filter((a) => {
    if (filter === "all") return true;
    return a.kind === filter;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "mission", "tool", "approval", "error"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {filtered.map((a) => (
          <div key={a.id} className="flex items-start gap-3 rounded-md border px-3 py-2 text-sm">
            <Activity className="mt-0.5 size-4 text-muted-foreground" />
            <div className="flex-1">
              <div className="font-medium">{a.title}</div>
              <div className="text-xs text-muted-foreground">{a.detail}</div>
            </div>
            <span className="text-xs text-muted-foreground">{formatWhen(a.at)}</span>
          </div>
        ))}
        {filtered.length === 0 && <EmptyState title="No activity" description="Activity will appear here as work happens." />}
      </div>
    </div>
  );
}

export function DevelopmentMemory({ section }: Props) {
  const memory = useCollection("memory");
  const [filter, setFilter] = useState<"all" | "decision" | "pattern" | "fact">("all");

  const filtered = memory.filter((m) => {
    if (filter === "all") return true;
    return m.kind === filter;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "decision", "pattern", "fact"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.memory.create({ title: "New memory", content: "", kind: "fact" });
          explainUnavailable(result, "Create memory");
        }}>
          <Plus className="size-4" />New
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((m) => (
          <Panel key={m.id} title={m.title} aside={<Tag tone="outline">{m.kind}</Tag>}>
            <p className="text-sm text-muted-foreground">{m.content}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>{m.source}</span>
              <span>{formatWhen(m.createdAt)}</span>
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No memories" description="Development memories will appear here." />}
      </div>
    </div>
  );
}

export function Dependencies({ section }: Props) {
  const dependencies = useCollection("dependencies");
  const [filter, setFilter] = useState<"all" | "outdated" | "vulnerable">("all");

  const filtered = dependencies.filter((d) => {
    if (filter === "all") return true;
    if (filter === "outdated") return d.status === "outdated";
    if (filter === "vulnerable") return d.status === "vulnerable";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "outdated", "vulnerable"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.dependencies.scan({});
          explainUnavailable(result, "Scan");
        }}>
          <Search className="size-4" />Scan
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map((d) => (
          <Panel key={d.id} title={d.name} aside={<Tag tone={d.status === "vulnerable" ? "attention" : d.status === "outdated" ? "unknown" : "live"}>{d.status}</Tag>}>
            <div className="flex items-center justify-between text-sm">
              <span className="font-mono">{d.currentVersion}</span>
              {d.latestVersion && <span className="text-muted-foreground">→ {d.latestVersion}</span>}
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No dependencies" description="Dependencies will appear here once scanned." />}
      </div>
    </div>
  );
}

export function DeveloperDocumentation({ section }: Props) {
  const docs = useCollection("developerDocs");
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Panel title="Documents">
          <div className="flex flex-col gap-1">
            {docs.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelected(d.id)}
                className={cn("rounded-md px-3 py-2 text-left text-sm", selected === d.id ? "bg-accent" : "hover:bg-muted")}
              >
                <div className="font-medium">{d.title}</div>
                <div className="text-xs text-muted-foreground">{d.type}</div>
              </button>
            ))}
            {docs.length === 0 && <EmptyState title="No documents" description="Generate documentation to get started." />}
          </div>
        </Panel>
        <Panel title={selected ? docs.find((d) => d.id === selected)?.title : "Select a document"}>
          {selected ? (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              {docs.find((d) => d.id === selected)?.content ?? "No content"}
            </div>
          ) : (
            <EmptyState title="Select a document" description="Choose a document to view." />
          )}
        </Panel>
      </div>
    </div>
  );
}

export function InfrastructureConnections({ section }: Props) {
  const connections = useCollection("infrastructureConnections");
  const [filter, setFilter] = useState<"all" | "cloud" | "database" | "storage">("all");

  const filtered = connections.filter((c) => {
    if (filter === "all") return true;
    if (filter === "cloud") return c.type === "cloud";
    if (filter === "database") return c.type === "database";
    if (filter === "storage") return c.type === "storage";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="flex gap-2">
        {(["all", "cloud", "database", "storage"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
        <Button size="sm" className="ml-auto" onClick={async () => {
          const result = await services.infrastructureConnections.create({ name: "New connection", type: "cloud" });
          explainUnavailable(result, "Create connection");
        }}>
          <Plus className="size-4" />New
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => (
          <Panel key={c.id} title={c.name} aside={<Tag tone={c.status === "connected" ? "live" : "attention"}>{c.status}</Tag>}>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center gap-2">
                <HardDrive className="size-4 text-muted-foreground" />
                <span>{c.type}</span>
              </div>
              {c.provider && <div className="text-xs text-muted-foreground">{c.provider}</div>}
            </div>
          </Panel>
        ))}
        {filtered.length === 0 && <EmptyState title="No connections" description="Connect infrastructure to get started." />}
      </div>
    </div>
  );
}

export function DeveloperSettings({ section }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={section.name} description={section.description} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="General">
          <div className="flex flex-col gap-4">
            <Field label="Default branch"><Input placeholder="main" /></Field>
            <Field label="Auto-merge"><Checkbox />Enable automatic merge for approved PRs</Field>
            <Field label="Require reviews"><Checkbox />Require code review before merge</Field>
          </div>
        </Panel>
        <Panel title="Integrations">
          <div className="flex flex-col gap-4">
            <Field label="Git provider">
              <Select>
                <SelectTrigger><SelectValue placeholder="Select provider" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="github">GitHub</SelectItem>
                  <SelectItem value="gitlab">GitLab</SelectItem>
                  <SelectItem value="bitbucket">Bitbucket</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="CI/CD">
              <Select>
                <SelectTrigger><SelectValue placeholder="Select CI/CD" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="github-actions">GitHub Actions</SelectItem>
                  <SelectItem value="gitlab-ci">GitLab CI</SelectItem>
                  <SelectItem value="jenkins">Jenkins</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
        </Panel>
        <Panel title="Notifications">
          <div className="flex flex-col gap-4">
            <Field label="Email notifications"><Checkbox />Notify on deployment failures</Field>
            <Field label="Slack notifications"><Checkbox />Notify on PR reviews</Field>
          </div>
        </Panel>
        <Panel title="Danger zone">
          <div className="flex flex-col gap-4">
            <Button variant="destructive" size="sm">Reset developer settings</Button>
            <Button variant="destructive" size="sm">Disconnect all repositories</Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
