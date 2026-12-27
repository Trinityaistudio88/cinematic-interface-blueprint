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
  Globe,
  HardDrive,
  History,
  Image,
  Import,
  KeyRound,
  Route,
  LayoutDashboard,
  LayoutPanelLeft,
  LifeBuoy,
  ListChecks,
  ListVideo,
  type LucideIcon,
  MessagesSquare,
  Mic,
  Monitor,
  MonitorPlay,
  Palette,
  PlugZap,
  Puzzle,
  Radar,
  Rocket,
  ScrollText,
  Server,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  SquareTerminal,
  Target,
  TestTubeDiagonal,
  Users,
  Video,
  Wallet,
  Webhook,
  Workflow,
  Zap,
} from "lucide-react";

import type { FeatureStatus } from "@/lib/contracts";
import type { RequirementId } from "./requirements";

export type EnvId = "command" | "intelligence" | "developer" | "studio" | "automation" | "control";

export type SectionView =
  | { type: "custom"; key: string }
  | { type: "remote"; columns: string[]; action: string; demoRows?: string[][] }
  | { type: "editor"; docKey: string; placeholder: string; fileName: string }
  | { type: "board"; boardKey: string; columns: string[]; itemLabel: string; frames?: boolean }
  | { type: "console"; label: string }
  | { type: "generator"; medium: "image" | "video" | "audio" | "voice" | "reel" };

export interface SectionDef {
  /** URL segment. "index" is the environment's landing screen. */
  id: string;
  title: string;
  summary: string;
  icon: LucideIcon;
  status: FeatureStatus;
  includes: string[];
  requires: RequirementId[];
  view: SectionView;
}

export interface Section extends SectionDef {
  env: EnvId;
  featureId: string;
}

export interface Environment {
  id: EnvId;
  name: string;
  short: string;
  tagline: string;
  prefix: string;
  icon: LucideIcon;
  sections: Section[];
}

const custom = (key: string): SectionView => ({ type: "custom", key });

const COMMAND: SectionDef[] = [
  { id: "index", title: "Command center", summary: "What needs attention, what is running and what you can do next.", icon: LayoutDashboard, status: "ui-ready", includes: ["Personal welcome", "Central intelligence input", "Morning briefing", "Active missions", "Recent projects", "Pending approvals", "Recent activity", "Agent status", "Connection health", "Quick actions", "Resume previous work"], requires: [], view: custom("command-home") },
  { id: "jarvis", title: "JARVIS", summary: "Your proactive personal assistant: briefings, reminders and hands-free help.", icon: Sparkles, status: "backend-required", includes: ["Assistant entry point", "Voice dictation", "Daily briefing preferences", "Follow-up reminders", "Hands-free mode"], requires: ["model-provider", "model-gateway"], view: custom("jarvis") },
  { id: "proactive", title: "Proactive intelligence", summary: "Approved watch rules that spot opportunities and suggest or start work.", icon: Radar, status: "backend-required", includes: ["Watch rules", "Suggestions inbox", "Permission level per rule", "Quiet hours", "Outcome learning"], requires: ["execution-worker", "model-provider"], view: custom("proactive") },
  { id: "projects", title: "Projects", summary: "Everything belongs to a project: repositories, conversations, skills, agents and memory.", icon: FolderKanban, status: "ui-ready", includes: ["Project library", "Example templates", "Create project", "Project detail"], requires: ["storage"], view: custom("projects") },
  { id: "approvals", title: "Approvals & safety", summary: "Every sensitive action waits here for your decision.", icon: ShieldCheck, status: "backend-required", includes: ["Pending approvals", "Risk level", "Approve or reject", "Approval policies", "Decision history"], requires: ["execution-worker"], view: custom("approvals") },
  { id: "activity", title: "Execution activity", summary: "An observable record of what agents and tools actually did.", icon: Activity, status: "backend-required", includes: ["Timeline of actions", "Tool calls", "Errors and recoveries", "Evidence links"], requires: ["execution-worker"], view: custom("activity") },
];

const INTELLIGENCE: SectionDef[] = [
  { id: "index", title: "Workspace", summary: "One conversation surface for every model, skill, tool and agent.", icon: MessagesSquare, status: "backend-required", includes: ["Conversation history, pins and folders", "Universal composer", "Slash commands and @ references", "Operating modes", "Attachments and dictation", "Adaptive right panel", "Conversation search and export"], requires: ["model-provider", "model-gateway"], view: custom("intelligence") },
  { id: "artifacts", title: "Artifacts", summary: "Documents, pages and code you can edit, version, preview and export.", icon: GalleryHorizontalEnd, status: "ui-ready", includes: ["Create artifact", "Markdown, code, HTML and text", "Version history", "Isolated preview", "Export to file"], requires: ["storage"], view: custom("artifacts") },
  { id: "compare", title: "Model comparison", summary: "Send one prompt to several models and read the answers side by side.", icon: LayoutPanelLeft, status: "backend-required", includes: ["Choose models", "Shared prompt", "Side-by-side answers", "Cost and speed per answer"], requires: ["model-provider", "model-gateway"], view: custom("compare") },
  { id: "branches", title: "Conversation branches", summary: "Fork a conversation at any message and explore another direction.", icon: GitBranch, status: "backend-required", includes: ["Branch from message", "Branch tree", "Switch and compare branches"], requires: ["model-provider", "storage"], view: { type: "remote", columns: ["Branch", "Forked from", "Model", "Messages", "Updated"], action: "Open workspace", demoRows: [["Launch plan — bolder tone", "Message 4", "Demo model A", "6", "Today"], ["Launch plan — shorter", "Message 4", "Demo model B", "3", "Yesterday"]] } },
  { id: "memory", title: "Memory & context", summary: "What the system remembers, where it came from and who can use it.", icon: BrainCircuit, status: "ui-ready", includes: ["Global, personal and project memory", "Agent and conversation memory", "Business knowledge and documents", "Procedures and decisions", "Source, owner and visibility", "Edit and delete"], requires: ["storage"], view: custom("memory") },
];

const DEVELOPER: SectionDef[] = [
  { id: "index", title: "Workbench", summary: "Explorer, editor, changes, terminal and preview in one place.", icon: Code2, status: "backend-required", includes: ["File explorer", "Code editor", "Change comparison", "Branch selector", "Terminal panel", "Repository intelligence", "Phone-friendly review"], requires: ["github", "execution-worker"], view: custom("workbench") },
  { id: "repositories", title: "Repositories", summary: "Browse and import your GitHub repositories.", icon: FolderGit2, status: "not-configured", includes: ["Repository browser", "Import repository", "Repository details"], requires: ["github"], view: { type: "remote", columns: ["Repository", "Default branch", "Visibility", "Language", "Last push"], action: "Import repository", demoRows: [["trinity/triapp-web", "main", "Private", "TypeScript", "2 hours ago"], ["trinity/teleshop", "main", "Private", "TypeScript", "Yesterday"], ["trinity/jarvis-core", "develop", "Private", "Python", "3 days ago"]] } },
  { id: "pull-requests", title: "Pull requests", summary: "Review, approve and merge proposed changes.", icon: GitPullRequest, status: "not-configured", includes: ["Open pull requests", "Checks", "Review and approve"], requires: ["github"], view: { type: "remote", columns: ["Pull request", "Repository", "Author", "Checks", "Updated"], action: "Connect GitHub", demoRows: [["Add checkout summary", "trinity/teleshop", "Agent: Builder", "Passing", "1 hour ago"], ["Refactor session store", "trinity/triapp-web", "Agent: Builder", "Running", "Today"]] } },
  { id: "issues", title: "Issues", summary: "Track bugs and tasks across repositories.", icon: ListChecks, status: "not-configured", includes: ["Issue list", "Labels", "Assign to agent"], requires: ["github"], view: { type: "remote", columns: ["Issue", "Repository", "Labels", "Assignee", "Updated"], action: "Connect GitHub", demoRows: [["Cart total rounds incorrectly", "trinity/teleshop", "bug", "Unassigned", "Today"]] } },
  { id: "terminal", title: "Terminal", summary: "A command line on an execution worker.", icon: SquareTerminal, status: "backend-required", includes: ["Command input", "Streaming output", "Session history"], requires: ["execution-worker"], view: { type: "console", label: "Terminal" } },
  { id: "builds", title: "Builds & tests", summary: "Build output and test results for each change.", icon: TestTubeDiagonal, status: "backend-required", includes: ["Build output", "Test results", "Failure summaries"], requires: ["execution-worker", "github"], view: { type: "console", label: "Build output" } },
  { id: "preview", title: "Application preview", summary: "See the running app for a branch.", icon: MonitorPlay, status: "backend-required", includes: ["Live preview", "Device sizes", "Share link"], requires: ["execution-worker", "hosting"], view: { type: "console", label: "Preview" } },
  { id: "deployments", title: "Deployments", summary: "Ship to hosting and see what is live.", icon: Rocket, status: "not-configured", includes: ["Deploy", "Deployment history", "Rollback"], requires: ["hosting", "github"], view: { type: "remote", columns: ["Deployment", "Project", "Target", "Status", "When"], action: "Connect hosting" } },
  { id: "environments", title: "Environments", summary: "Settings and secrets per environment, kept in the vault.", icon: SlidersHorizontal, status: "backend-required", includes: ["Environment list", "Variable names", "Secret references"], requires: ["credential-vault", "hosting"], view: { type: "remote", columns: ["Variable", "Environment", "Kind", "Reference", "Updated"], action: "See what is needed" } },
  { id: "instructions", title: "Project instructions", summary: "Standing instructions agents read before working in a repository.", icon: FileText, status: "ui-ready", includes: ["AGENTS.md / CLAUDE.md style instructions", "Edit", "Export to file"], requires: ["storage"], view: { type: "editor", docKey: "dev-instructions", placeholder: "# Project instructions\n\nDescribe conventions, commands and rules agents must follow in this repository.", fileName: "AGENTS.md" } },
  { id: "history", title: "Development missions", summary: "Past and running development work by agents.", icon: History, status: "backend-required", includes: ["Mission list", "Changes made", "Evidence"], requires: ["execution-worker", "github"], view: { type: "remote", columns: ["Mission", "Repository", "Agent", "Result", "When"], action: "Create a mission" } },
];

const STUDIO: SectionDef[] = [
  { id: "index", title: "Production", summary: "Creative projects moving through organized production stages.", icon: Clapperboard, status: "ui-ready", includes: ["Creative project library", "Production stages", "Cinematic preview", "Stage navigation"], requires: ["storage", "media-provider"], view: custom("studio") },
  { id: "brands", title: "Brands", summary: "The brands you produce for, with voice and visual rules.", icon: Palette, status: "ui-ready", includes: ["Brand list", "Voice notes", "Visual rules"], requires: ["storage"], view: { type: "board", boardKey: "brands", columns: ["Brands"], itemLabel: "brand" } },
  { id: "campaigns", title: "Campaigns", summary: "Campaign workspaces from brief to publication.", icon: Target, status: "ui-ready", includes: ["Campaign board", "Stage tracking"], requires: ["storage"], view: { type: "board", boardKey: "campaigns", columns: ["Brief", "Pre-production", "Production", "Review", "Published"], itemLabel: "campaign" } },
  { id: "brief", title: "Creative brief", summary: "Objective, audience, message and deliverables.", icon: FileText, status: "ui-ready", includes: ["Brief editor", "Export"], requires: ["storage"], view: { type: "editor", docKey: "studio-brief", placeholder: "# Creative brief\n\n## Objective\n\n## Audience\n\n## Single-minded message\n\n## Deliverables\n", fileName: "creative-brief.md" } },
  { id: "storyboard", title: "Storyboard", summary: "Frames in sequence, act by act.", icon: Film, status: "ui-ready", includes: ["Frames per act", "Frame notes", "Reorder by act"], requires: ["storage", "media-provider"], view: { type: "board", boardKey: "storyboard", columns: ["Act I — Setup", "Act II — Turn", "Act III — Payoff"], itemLabel: "frame", frames: true } },
  { id: "shots", title: "Shot list", summary: "Every shot, its framing and its state.", icon: ListVideo, status: "ui-ready", includes: ["Shot cards", "Status per shot"], requires: ["storage"], view: { type: "board", boardKey: "shots", columns: ["Planned", "Generated", "Approved"], itemLabel: "shot" } },
  { id: "script", title: "Script", summary: "Voiceover, dialogue and on-screen text.", icon: ScrollText, status: "ui-ready", includes: ["Script editor", "Export"], requires: ["storage"], view: { type: "editor", docKey: "studio-script", placeholder: "SCENE 1 — INT. STUDIO — NIGHT\n\nVO: ", fileName: "script.md" } },
  { id: "image", title: "Image", summary: "Direct still images with reference, framing and look.", icon: Image, status: "not-configured", includes: ["Prompt and direction", "Aspect ratio", "Preview canvas"], requires: ["media-provider"], view: { type: "generator", medium: "image" } },
  { id: "video", title: "Video", summary: "Direct shots with motion, duration and framing.", icon: Video, status: "not-configured", includes: ["Shot direction", "Duration and ratio", "Cinematic preview"], requires: ["media-provider"], view: { type: "generator", medium: "video" } },
  { id: "audio", title: "Audio", summary: "Music beds and sound design.", icon: AudioLines, status: "not-configured", includes: ["Sound direction", "Length", "Preview"], requires: ["media-provider"], view: { type: "generator", medium: "audio" } },
  { id: "voice", title: "Voice", summary: "Narration and character voices.", icon: Mic, status: "not-configured", includes: ["Script to voice", "Voice choice", "Preview"], requires: ["media-provider"], view: { type: "generator", medium: "voice" } },
  { id: "reels", title: "Reels", summary: "Vertical short-form production.", icon: Smartphone, status: "not-configured", includes: ["9:16 canvas", "Hook and beats", "Preview"], requires: ["media-provider"], view: { type: "generator", medium: "reel" } },
  { id: "carousels", title: "Carousels", summary: "Slide-by-slide social carousels.", icon: GalleryHorizontalEnd, status: "ui-ready", includes: ["Slides", "Copy per slide"], requires: ["storage"], view: { type: "board", boardKey: "carousel", columns: ["Slides"], itemLabel: "slide", frames: true } },
  { id: "timeline", title: "Timeline", summary: "Arrange video, audio and subtitles on tracks.", icon: Clock, status: "backend-required", includes: ["Tracks", "Playhead", "Clip arrangement"], requires: ["media-provider", "storage"], view: custom("timeline") },
  { id: "subtitles", title: "Subtitles", summary: "Write and time captions.", icon: Captions, status: "ui-ready", includes: ["Subtitle editor", "Export"], requires: ["storage"], view: { type: "editor", docKey: "studio-subtitles", placeholder: "1\n00:00:00,000 --> 00:00:02,400\n", fileName: "subtitles.srt" } },
  { id: "assets", title: "Asset library", summary: "Every image, clip and sound, organized by project.", icon: Boxes, status: "backend-required", includes: ["Media grid", "Filters", "Asset details"], requires: ["storage"], view: { type: "remote", columns: ["Asset", "Type", "Project", "Stage", "Added"], action: "See what is needed" } },
  { id: "review", title: "Review & quality", summary: "Inspect deliverables and approve or request revisions.", icon: ShieldCheck, status: "backend-required", includes: ["Creative review", "Quality inspection", "Revision history"], requires: ["storage"], view: { type: "remote", columns: ["Deliverable", "Campaign", "Quality check", "Revision", "Decision"], action: "See what is needed" } },
  { id: "export", title: "Export center", summary: "Render and download final files.", icon: FileDown, status: "backend-required", includes: ["Export presets", "Render queue"], requires: ["execution-worker", "storage"], view: { type: "remote", columns: ["Export", "Format", "Resolution", "Status", "When"], action: "See what is needed" } },
  { id: "calendar", title: "Publishing calendar", summary: "Plan what goes out and when.", icon: CalendarDays, status: "ui-ready", includes: ["Weekly plan", "Planned posts"], requires: ["storage", "social-channel"], view: { type: "board", boardKey: "calendar", columns: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], itemLabel: "post" } },
  { id: "channels", title: "Social channels", summary: "Accounts connected for publishing.", icon: Share2, status: "not-configured", includes: ["Channel connections", "Publishing permissions"], requires: ["social-channel"], view: { type: "remote", columns: ["Channel", "Account", "Permissions", "Status", "Verified"], action: "Connect a channel" } },
];

const AUTOMATION: SectionDef[] = [
  { id: "index", title: "AI employees", summary: "Agents with a role, skills, tools, memory, budget and approval rules.", icon: Users, status: "backend-required", includes: ["Employee directory", "Agent creation wizard", "Skill and tool assignment", "Memory and budget settings", "Approval rule per agent"], requires: ["agent-runtime", "model-provider"], view: custom("agents") },
  { id: "missions", title: "Mission control", summary: "Persistent multi-step objectives with steps, dependencies and status.", icon: Target, status: "backend-required", includes: ["Create mission", "Mission timeline", "Step dependencies", "Active execution", "Human intervention"], requires: ["execution-worker", "model-provider"], view: custom("missions") },
  { id: "schedules", title: "Scheduled tasks", summary: "Work that runs later or on repeat.", icon: Clock, status: "backend-required", includes: ["Schedule list", "Next run", "Pause and resume"], requires: ["execution-worker"], view: { type: "remote", columns: ["Task", "Schedule", "Agent", "Next run", "Last result"], action: "Create a mission" } },
  { id: "library", title: "Automation library", summary: "Workflows from n8n, ready to run or trigger.", icon: Workflow, status: "not-configured", includes: ["Workflow list", "Run workflow", "Workflow packages"], requires: ["n8n"], view: { type: "remote", columns: ["Workflow", "Trigger", "Active", "Last run", "Result"], action: "Connect n8n", demoRows: [["New order → fulfilment", "Webhook", "Yes", "10 min ago", "Success"], ["Weekly content digest", "Schedule", "Yes", "Monday", "Success"]] } },
  { id: "triggers", title: "Event triggers", summary: "Events that can start missions and workflows.", icon: Webhook, status: "backend-required", includes: ["Trigger list", "Event source", "Linked action"], requires: ["execution-worker"], view: { type: "remote", columns: ["Trigger", "Source", "Starts", "Enabled", "Last fired"], action: "See what is needed" } },
  { id: "history", title: "Execution history", summary: "Every run, its result and its evidence.", icon: History, status: "backend-required", includes: ["Run list", "Duration and cost", "Result evidence"], requires: ["execution-worker"], view: { type: "remote", columns: ["Run", "Mission", "Agent", "Duration", "Result"], action: "See what is needed" } },
  { id: "recovery", title: "Recovery & intervention", summary: "Failed tasks that can be retried, resumed or taken over.", icon: LifeBuoy, status: "backend-required", includes: ["Failed tasks", "Retry and resume", "Take over manually"], requires: ["execution-worker"], view: { type: "remote", columns: ["Task", "Failed step", "Error", "Attempts", "Action"], action: "See what is needed" } },
  { id: "browser", title: "Browser control", summary: "An authorized browser the system can operate while you watch.", icon: Globe, status: "not-configured", includes: ["Session view", "Action log", "Take over", "Allowed sites"], requires: ["cloud-browser"], view: custom("session-browser") },
  { id: "computer", title: "Computer control", summary: "A paired computer the system can operate with your approval.", icon: Monitor, status: "not-configured", includes: ["Pairing", "Screen view", "Action log", "Emergency stop"], requires: ["desktop-companion"], view: custom("session-computer") },
  { id: "phone", title: "Phone control", summary: "Supported phone actions through a paired companion.", icon: Smartphone, status: "not-configured", includes: ["Pairing", "Supported actions", "Platform limits"], requires: ["mobile-companion"], view: custom("session-phone") },
  { id: "muse", title: "MUSE & external agents", summary: "AI employees that run outside Trinity Omni and accept missions.", icon: Bot, status: "not-configured", includes: ["Connection status", "Send a mission", "Conversation entry point", "Reported results"], requires: ["muse"], view: custom("muse") },
];

const CONTROL: SectionDef[] = [
  { id: "index", title: "System overview", summary: "The honest state of every part of the system.", icon: CircuitBoard, status: "ui-ready", includes: ["System health", "What is connected", "What is pending", "Next steps"], requires: [], view: custom("control-home") },
  { id: "connections", title: "Connections", summary: "One wizard for every provider, API, server and device.", icon: PlugZap, status: "integration-pending", includes: ["Provider marketplace", "Connection wizard", "Custom API connection", "Health and verification", "Revocation"], requires: ["credential-vault", "connection-gateway"], view: custom("connections") },
  { id: "mcp", title: "MCP servers", summary: "Remote and local MCP servers that add tools and resources.", icon: Server, status: "integration-pending", includes: ["Remote servers", "Local servers through the companion", "Discovered tools"], requires: ["connection-gateway", "desktop-companion"], view: custom("mcp") },
  { id: "import", title: "Claude configuration import", summary: "Bring over MCP servers from Claude Desktop or Claude Code.", icon: Import, status: "ui-ready", includes: ["Paste configuration", "Inspect servers", "Local versus cloud", "Credentials never shown"], requires: ["connection-gateway"], view: custom("config-import") },
  { id: "skills", title: "Skills", summary: "Add a skill in a few clicks and decide where it applies.", icon: Zap, status: "integration-pending", includes: ["Add skill", "Install preview", "Permissions and dependencies", "Enable, disable, edit, duplicate, export, roll back", "Assign to projects and agents"], requires: ["agent-runtime", "package-inspector"], view: custom("skills") },
  { id: "plugins", title: "Plugins", summary: "Bundles of skills, agents, commands and servers.", icon: Puzzle, status: "integration-pending", includes: ["Marketplace", "Install preview", "Compatibility", "Version pinning and removal"], requires: ["agent-runtime", "package-inspector"], view: custom("plugins") },
  { id: "models", title: "Model registry", summary: "Every model, what it claims to do and what has been verified.", icon: BrainCircuit, status: "backend-required", includes: ["Models by provider", "Requested versus verified capabilities", "Routing and fallbacks"], requires: ["model-provider", "connection-gateway"], view: custom("models") },
  { id: "credentials", title: "Credentials", summary: "References to keys held in the vault. Keys are never shown.", icon: KeyRound, status: "backend-required", includes: ["Credential references", "Rotation", "Revocation"], requires: ["credential-vault", "sign-in"], view: custom("credentials") },
  { id: "usage", title: "Usage & budgets", summary: "AI usage, cost and prepaid budget limits.", icon: Wallet, status: "backend-required", includes: ["Usage by provider", "Cost tracking", "Prepaid budget controls", "Limits per agent"], requires: ["model-gateway"], view: custom("usage") },
  { id: "security", title: "Security center", summary: "The protections in place today and the ones still to come.", icon: ShieldCheck, status: "ui-ready", includes: ["Security posture", "Open risks", "Safety rules"], requires: ["sign-in", "credential-vault"], view: custom("security") },
  { id: "audit", title: "Audit log", summary: "A permanent record of sensitive actions.", icon: ScrollText, status: "backend-required", includes: ["Who did what", "When", "From where"], requires: ["storage", "sign-in"], view: { type: "remote", columns: ["When", "Actor", "Action", "Target", "Result"], action: "See what is needed" } },
  { id: "permissions", title: "Permission policies", summary: "What agents may do alone and what always needs you.", icon: FileCode2, status: "ui-ready", includes: ["Policy per action type", "Ask, allow or block"], requires: ["agent-runtime"], view: custom("policies") },
  { id: "infrastructure", title: "Infrastructure", summary: "Servers and workers that run your system.", icon: HardDrive, status: "not-configured", includes: ["Servers", "Workers", "Health"], requires: ["hosting", "execution-worker"], view: { type: "remote", columns: ["Server", "Provider", "Role", "Health", "Checked"], action: "Connect hosting" } },
  { id: "settings", title: "Settings", summary: "Appearance, motion and demonstration mode.", icon: Settings, status: "ui-ready", includes: ["Theme", "Reduced motion", "Demo mode", "Owner profile"], requires: [], view: custom("settings") },
  { id: "gateway", title: "Gateway", summary: "Decide which provider answers first, what happens if it fails, and how much may be spent.", icon: Route, status: "backend-required", includes: ["Provider order and fallbacks", "Default model", "Timeout and retries", "Prepaid spending cap", "Request path"], requires: ["model-gateway", "model-provider", "credential-vault"], view: custom("gateway") },
];

/** Screens shown directly in an environment's navigation. The rest sit under "More". */
export const PRIMARY_SECTIONS: Record<EnvId, string[]> = {
  command: ["index", "jarvis", "proactive", "projects", "approvals", "activity"],
  intelligence: ["index", "artifacts", "memory", "compare"],
  developer: ["index", "repositories", "pull-requests", "terminal", "deployments"],
  studio: ["index", "campaigns", "storyboard", "image", "video", "timeline"],
  automation: ["index", "missions", "browser", "computer", "phone", "muse"],
  control: ["index", "connections", "gateway", "skills", "plugins", "models"],
};

function build(
  id: EnvId,
  name: string,
  short: string,
  tagline: string,
  prefix: string,
  icon: LucideIcon,
  defs: SectionDef[],
): Environment {
  return {
    id,
    name,
    short,
    tagline,
    prefix,
    icon,
    sections: defs.map((def, index) => ({
      ...def,
      env: id,
      featureId: `${prefix}-${String(index + 1).padStart(3, "0")}`,
    })),
  };
}

export const ENVIRONMENTS: Environment[] = [
  build("command", "Omni Command", "Command", "Your executive command center.", "CMD", Command, COMMAND),
  build("intelligence", "Omni Intelligence", "Intelligence", "Every model, one conversation.", "INT", MessagesSquare, INTELLIGENCE),
  build("developer", "Omni Developer", "Developer", "A professional development environment.", "DEV", Code2, DEVELOPER),
  build("studio", "Omni Studio", "Studio", "Cinematic creative production.", "STU", Clapperboard, STUDIO),
  build("automation", "Omni Automation", "Automation", "Autonomous execution, under your control.", "AUT", Bot, AUTOMATION),
  build("control", "Omni Control", "Control", "Connections, skills, security and system health.", "CTL", SlidersHorizontal, CONTROL),
];

const ENV_IDS = new Set<string>(ENVIRONMENTS.map((environment) => environment.id));

export function isEnvId(value: string): value is EnvId {
  return ENV_IDS.has(value);
}

export function getEnvironment(id: string): Environment | undefined {
  return ENVIRONMENTS.find((environment) => environment.id === id);
}

export function getSection(envId: string, sectionId: string): Section | undefined {
  return getEnvironment(envId)?.sections.find((section) => section.id === sectionId);
}

export const ALL_SECTIONS: Section[] = ENVIRONMENTS.flatMap((environment) => environment.sections);
