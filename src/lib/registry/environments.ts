/**
 * The six OMNI environments and every screen inside them.
 * Order is append-only: feature IDs (CMD-001, INT-002, ...) come from position.
 */
import {
  Activity,
  AudioLines,
  Bot,
  Boxes,
  BrainCircuit,
  CalendarDays,
  Captions,
  CircuitBoard,
  Clapperboard,
  Clock,
  Code2,
  Command,
  FileCode2,
  FileDown,
  FileText,
  Film,
  FolderGit2,
  FolderKanban,
  GalleryHorizontalEnd,
  GitBranch,
  GitPullRequest,
  HardDrive,
  History,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  Lock,
  MessagesSquare,
  Mic,
  Monitor,
  Network,
  Package,
  Palette,
  Plug,
  Puzzle,
  Radio,
  RefreshCcw,
  ScrollText,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SquareTerminal,
  TestTubeDiagonal,
  Timer,
  Users,
  Wallet,
  Workflow,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { requirementsFor, type RequirementId } from "./requirements";
import { connectorMatches } from "./connectors";

export type ViewKind =
  | "custom"
  | "remote"
  | "editor"
  | "board"
  | "console"
  | "generator";

export type ScreenStatus =
  | "ui-ready"
  | "backend-required"
  | "connection-not-configured"
  | "integration-pending";

export interface ScreenDef {
  /** Stable feature ID, positional and append-only. */
  id: string;
  /** URL segment under the environment, e.g. "artifacts". Empty for the environment home. */
  slug: string;
  name: string;
  description: string;
  icon: LucideIcon;
  /** Custom React view key in CUSTOM_SCREENS, or a generic view kind. */
  view: string;
  /** Resources this screen needs before it can work for real. */
  needs: RequirementId[];
}

export interface EnvironmentDef {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** Route segment, e.g. "intelligence". Command uses "command" and home "/". */
  slug: string;
  icon: LucideIcon;
  /** Max entries in the primary navigation; the rest live in "All sections". */
  primary: string[];
  sections: ScreenDef[];
}

let counter = 0;

function screen(
  envPrefix: string,
  name: string,
  description: string,
  icon: LucideIcon,
  view: string,
  needs: RequirementId[] = [],
  slug?: string,
): ScreenDef {
  counter += 1;
  const id = `${envPrefix}-${String(counter).padStart(3, "0")}`;
  return { id, slug: slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""), name, description, icon, view, needs };
}

function env(
  prefix: string,
  name: string,
  tagline: string,
  description: string,
  slug: string,
  icon: LucideIcon,
  primary: string[],
  sections: ScreenDef[],
): EnvironmentDef {
  return { id: slug, name, tagline, description, slug, icon, primary, sections };
}

const COMMAND: ScreenDef[] = [
  screen("CMD", "Command center", "Your command center for active missions, approvals, health and next actions.", LayoutDashboard, "command-home", [], ""),
  screen("CMD", "JARVIS", "Conversational commander for planning, delegation and approvals.", Sparkles, "jarvis", ["model-provider", "model-gateway"]),
  screen("CMD", "Proactive intelligence", "Background analysis that prepares useful work before you ask.", BrainCircuit, "proactive", ["execution-worker", "model-provider"]),
  screen("CMD", "Projects", "Switch between workspaces and the projects inside them.", FolderKanban, "projects", ["persistent-storage"]),
  screen("CMD", "Approvals & safety", "Review consequential actions before they happen.", ShieldCheck, "approvals", ["execution-worker"]),
  screen("CMD", "Execution activity", "Live feed of everything Omni is doing.", Activity, "activity", ["execution-worker"]),
];

const INTELLIGENCE: ScreenDef[] = [
  screen("INT", "Workspace", "Conversational workbench with files, artifacts and tool results.", MessagesSquare, "intelligence", ["model-provider", "model-gateway"]),
  screen("INT", "Artifacts", "Documents, code, presentations and previews produced by Omni.", FileText, "artifacts", ["persistent-storage"]),
  screen("INT", "Model comparison", "Compare models on quality, latency, cost and reliability.", GitBranch, "compare", ["model-provider", "model-gateway"]),
  screen("INT", "Conversation branches", "Explore alternative directions without losing the main thread.", FolderGit2, "remote", ["model-provider", "persistent-storage"]),
  screen("INT", "Memory & context", "What Omni remembers, where it came from and how to correct it.", BrainCircuit, "memory", ["persistent-storage"]),
];

const DEVELOPER: ScreenDef[] = [
  screen("DEV", "Workbench", "Coding environment with files, diffs and mission history.", Code2, "workbench", ["github", "execution-worker"]),
  screen("DEV", "Repositories", "Connected GitHub repositories, branches and sync status.", FolderGit2, "remote", ["github"]),
  screen("DEV", "Pull requests", "Review, comment and merge pull requests.", GitPullRequest, "remote", ["github"]),
  screen("DEV", "Issues", "Triage issues and turn them into missions.", CircleDot, "remote", ["github"]),
  screen("DEV", "Terminal", "Persistent shell sessions in sandboxed environments.", SquareTerminal, "console", ["execution-worker"]),
  screen("DEV", "Builds & tests", "CI status, logs and test results.", ListChecks, "console", ["execution-worker", "github"]),
  screen("DEV", "Application preview", "Live preview of the application being built.", Monitor, "console", ["execution-worker", "hosting"]),
  screen("DEV", "Deployments", "Release history and deployment status.", Rocket, "remote", ["hosting", "github"]),
  screen("DEV", "Environments", "Staging and production configuration.", Server, "remote", ["credential-vault", "hosting"]),
  screen("DEV", "Project instructions", "AGENTS.md and repo-level guidance for Omni.", FileCode2, "editor", ["persistent-storage"]),
  screen("DEV", "Development missions", "Engineering work delegated to agents.", History, "remote", ["execution-worker", "github"]),
  screen("DEV", "Developer overview", "Unified view of repositories, missions, builds, deployments and recovery status.", LayoutDashboard, "developer-overview", ["github", "execution-worker"]),
  screen("DEV", "Coding studio", "Full-screen code editor with file tree, syntax highlighting, and AI pair programming.", Code2, "coding-studio", ["execution-worker", "github"]),
  screen("DEV", "Development missions", "Plan, execute, and track development missions from idea to deployment.", Target, "development-missions", ["execution-worker", "model-provider"]),
  screen("DEV", "Code review", "AI-assisted code review with inline comments, suggestions, and approval workflows.", FileSearch, "code-review", ["execution-worker", "model-provider"]),
  screen("DEV", "Testing lab", "Automated test generation, execution, and coverage analysis.", TestTubeDiagonal, "testing-lab", ["execution-worker"]),
  screen("DEV", "Bug intelligence", "Intelligent bug detection, classification, and root cause analysis.", Bug, "bug-intelligence", ["model-provider", "persistent-storage"]),
  screen("DEV", "Deployments", "Deployment pipelines, environments, and rollback management.", Rocket, "deployments", ["hosting", "github"]),
  screen("DEV", "Developer environments", "Sandboxed development environments with isolated dependencies and services.", Boxes, "developer-environments", ["credential-vault", "execution-worker"]),
  screen("DEV", "Software factory", "Automated software generation from specifications and requirements.", Factory, "software-factory", ["execution-worker", "model-provider"]),
  screen("DEV", "Architecture explorer", "Visualize and navigate codebase architecture, dependencies, and relationships.", Network, "architecture-explorer", ["execution-worker", "persistent-storage"]),
  screen("DEV", "Terminal sessions", "Persistent terminal sessions with history, sharing, and AI assistance.", Terminal, "terminal-sessions", ["execution-worker"]),
  screen("DEV", "Execution environments", "Manage sandboxed execution environments for builds, tests, and deployments.", Container, "execution-environments", ["execution-worker", "credential-vault"]),
  screen("DEV", "Recovery center", "System recovery, rollback, and disaster recovery procedures.", RefreshCcw, "recovery-center", ["execution-worker", "persistent-storage"]),
  screen("DEV", "Commercial readiness", "Assess and improve commercial viability of software products.", DollarSign, "commercial-readiness", ["model-provider", "execution-worker"]),
  screen("DEV", "Development activity", "Real-time development activity feed and progress tracking.", Activity, "development-activity", ["execution-worker", "persistent-storage"]),
  screen("DEV", "Development memory", "Persistent memory of development decisions, patterns, and learnings.", Brain, "development-memory", ["model-provider", "persistent-storage"]),
  screen("DEV", "Dependencies", "Dependency management, vulnerability scanning, and license compliance.", Package, "dependencies", ["github"]),
  screen("DEV", "Developer documentation", "Auto-generated and AI-assisted documentation for codebases.", FileText, "developer-documentation", ["model-provider", "persistent-storage"]),
  screen("DEV", "Infrastructure connections", "Connect and manage cloud infrastructure, databases, and services.", Cloud, "infrastructure-connections", ["hosting", "execution-worker"]),
  screen("DEV", "Developer settings", "Personalize development environment, preferences, and integrations.", Settings, "developer-settings", []),
];

const STUDIO: ScreenDef[] = [
  screen("STU", "Production", "Campaign workspace: brief, story, assets and exports.", Clapperboard, "studio", ["persistent-storage", "media-provider"]),
  screen("STU", "Brands", "Brand kits, voice and visual rules.", Palette, "board", ["persistent-storage"]),
  screen("STU", "Campaigns", "Campaigns in production, review and scheduled states.", FolderKanban, "board", ["persistent-storage"]),
  screen("STU", "Creative brief", "Objectives, audience, message and constraints.", FileText, "editor", ["persistent-storage"]),
  screen("STU", "Storyboard", "Scenes, shots and narrative flow.", GalleryHorizontalEnd, "board", ["persistent-storage", "media-provider"]),
  screen("STU", "Shot list", "Every shot with framing, duration and asset status.", ListChecks, "board", ["persistent-storage"]),
  screen("STU", "Script", "Script drafts with speaker, tone and timing.", ScrollText, "editor", ["persistent-storage"]),
  screen("STU", "Image", "Generate and edit images from a brief.", ImageIcon, "generator", ["media-provider"]),
  screen("STU", "Video", "Generate video clips and scenes.", Film, "generator", ["media-provider"]),
  screen("STU", "Audio", "Music, sound effects and mix.", AudioLines, "generator", ["media-provider"]),
  screen("STU", "Voice", "Voice-over generation and cloning controls.", Mic, "generator", ["media-provider"]),
  screen("STU", "Reels", "Short-form vertical video assembly.", Radio, "generator", ["media-provider"]),
  screen("STU", "Carousels", "Multi-slide carousels for social.", GalleryHorizontalEnd, "board", ["persistent-storage"]),
  screen("STU", "Timeline", "Multi-track editor for video, audio, captions and graphics.", Film, "timeline", ["media-provider", "persistent-storage"]),
  screen("STU", "Subtitles", "Captions, translations and styles.", Captions, "editor", ["persistent-storage"]),
  screen("STU", "Asset library", "Every generated and uploaded asset with provenance.", Library, "remote", ["persistent-storage"]),
  screen("STU", "Review & quality", "Approval chain, quality scores and revision requests.", ShieldCheck, "remote", ["persistent-storage"]),
  screen("STU", "Export center", "Render final deliverables in every format.", FileDown, "remote", ["execution-worker", "persistent-storage"]),
  screen("STU", "Publishing calendar", "Schedule posts across channels.", CalendarDays, "board", ["persistent-storage"]),
  screen("STU", "Social channels", "Connected accounts and publish status.", Share2, "remote", ["social-channel"]),
];

const AUTOMATION: ScreenDef[] = [
  screen("AUT", "AI employees", "Agents with role, skills, permissions and performance.", Bot, "agents", ["agent-runtime", "model-provider"]),
  screen("AUT", "Mission control", "Active missions, queues and blockers.", Target, "missions", ["execution-worker", "model-provider"]),
  screen("AUT", "Scheduled tasks", "Recurring jobs with time zone and history.", Clock, "remote", ["execution-worker"]),
  screen("AUT", "Automation library", "Templates for common workflows.", Library, "remote", ["n8n"]),
  screen("AUT", "Event triggers", "Webhooks, schedules and file events that start work.", Zap, "remote", ["execution-worker"]),
  screen("AUT", "Execution history", "Every run with inputs, outputs and cost.", History, "remote", ["execution-worker"]),
  screen("AUT", "Recovery & intervention", "Failed runs, retries and human takeover.", RefreshCcw, "remote", ["execution-worker"]),
  screen("AUT", "Browser control", "Cloud browser sessions the AI can operate.", Globe, "session-browser", ["browser"]),
  screen("AUT", "Computer control", "Desktop apps through the companion app.", Monitor, "session-computer", ["desktop-companion"]),
  screen("AUT", "Phone control", "Mobile notifications and device actions.", Smartphone, "session-phone", ["mobile-companion"]),
  screen("AUT", "MUSE & external agents", "Route work to MUSE and other agents.", Users, "muse", ["muse"]),
];

const CONTROL: ScreenDef[] = [
  screen("CTL", "System overview", "Connections, models, agents, usage and health.", LayoutDashboard, "control-home", []),
  screen("CTL", "Connections", "Every connection with verification, scopes and sync.", Plug, "connections", ["credential-vault", "connection-gateway"]),
  screen("CTL", "MCP servers", "Installed MCP servers and their tool permissions.", Wrench, "mcp", ["connection-gateway", "desktop-companion"]),
  screen("CTL", "Claude configuration import", "Import an existing Claude Desktop configuration.", FileDown, "config-import", ["connection-gateway"]),
  screen("CTL", "Skills", "Reusable procedures Omni can run.", Puzzle, "skills", ["agent-runtime", "package-inspector"]),
  screen("CTL", "Plugins", "Bundles of skills, tools and UI.", Boxes, "plugins", ["agent-runtime", "package-inspector"]),
  screen("CTL", "Model registry", "Available models, capabilities, limits and cost.", BrainCircuit, "models", ["model-provider", "connection-gateway"]),
  screen("CTL", "Credentials", "Stored credentials, never shown after saving.", KeyRound, "credentials", ["credential-vault", "sign-in"]),
  screen("CTL", "Usage & budgets", "Spend, quotas and alerts per provider and project.", Wallet, "usage", ["model-gateway"]),
  screen("CTL", "Security center", "Secret scanning, permissions and risky actions.", ShieldCheck, "security", ["sign-in", "credential-vault"]),
  screen("CTL", "Audit log", "Who did what, when and from where.", ScrollText, "remote", ["persistent-storage", "sign-in"]),
  screen("CTL", "Permission policies", "What agents may do without asking.", Lock, "policies", ["agent-runtime"]),
  screen("CTL", "Infrastructure", "Workers, browsers, phones and hosting health.", HardDrive, "remote", ["hosting", "execution-worker"]),
  screen("CTL", "Settings", "Appearance, notifications, privacy and data.", Settings, "settings", []),
  screen("CTL", "Gateway", "Central model gateway: routing, fallbacks, usage, credentials.", Network, "gateway", ["model-gateway", "model-provider", "credential-vault"]),
];

export const ENVIRONMENTS: EnvironmentDef[] = [
  env("CMD", "Omni Command", "Command", "Mission control for everything Omni is doing.", "command", Command, ["command-home", "jarvis", "proactive", "projects", "approvals"], COMMAND),
  env("INT", "Omni Intelligence", "Intelligence", "Conversational work, artifacts and model choice.", "intelligence", BrainCircuit, ["intelligence", "artifacts", "compare", "branches", "memory"], INTELLIGENCE),
  env("DEV", "Omni Developer", "Developer", "Build, review, test and ship software.", "developer", Code2, ["workbench", "repositories", "pull-requests", "issues", "terminal", "builds"], DEVELOPER),
  env("STU", "Omni Studio", "Studio", "Create images, video, audio and social content.", "studio", Clapperboard, ["studio", "brands", "campaigns", "brief", "storyboard", "image", "video", "audio", "voice", "reels", "timeline"], STUDIO),
  env("AUT", "Omni Automation", "Automation", "AI employees, missions and schedules.", "automation", Workflow, ["agents", "missions", "schedules", "library", "triggers", "history", "browser", "computer", "phone", "muse"], AUTOMATION),
  env("CTL", "Omni Control", "Control", "Connections, models, skills, security and settings.", "control", Settings, ["control-home", "connections", "mcp", "skills", "plugins", "models", "credentials", "usage", "security", "gateway", "settings"], CONTROL),
];

export const HOME_ENV_SLUG = "command";

export function findEnvironment(slug: string): EnvironmentDef | undefined {
  return ENVIRONMENTS.find((e) => e.slug === slug);
}

export function findSection(envSlug: string, sectionSlug: string): { env: EnvironmentDef; section: ScreenDef } | undefined {
  const e = findEnvironment(envSlug);
  if (!e) return undefined;
  const section = e.sections.find((s) => s.slug === sectionSlug) ?? (sectionSlug === "" ? e.sections[0] : undefined);
  return section ? { env: e, section } : undefined;
}

export function statusFor(section: ScreenDef, connectedTemplateIds: string[]): ScreenStatus {
  const reqs = requirementsFor(section.needs);
  const has = (id: RequirementId) => {
    const r = reqs.find((x) => x.id === id);
    if (!r) return false;
    if (r.via === "connection") return connectedTemplateIds.some((t) => connectorMatches(t, r.connector));
    if (r.via === "companion") return false;
    return false; // backend requirements are never satisfied in the frontend
  };
  if (section.needs.length === 0) return "ui-ready";
  if (section.needs.every((n) => has(n))) return "ui-ready";
  const unmet = section.needs.filter((n) => !has(n));
  const onlyConnections = unmet.every((n) => {
    const r = reqs.find((x) => x.id === n);
    return r?.via === "connection";
  });
  return onlyConnections ? "connection-not-configured" : "backend-required";
}
