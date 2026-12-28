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
  Layers,
  LifeBuoy,
  ListChecks,
  ListVideo,
  type LucideIcon,
  MessagesSquare,
  Mic,
  Monitor,
  MonitorPlay,
  Package,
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
  Terminal,
  TestTubeDiagonal,
  Users,
  Video,
  Wallet,
  Webhook,
  Workflow,
  Zap,
  Bug,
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
  { id: "builds", title: "Builds & tests", summary: "Build output and test results for each change.", icon: TestTubeDiagonal, status: "backend-required", includes: ["Build output", "Test results", "Failure summaries"], requires: ["execution-worker", "github"], view: { type: "console", label: "Build output" } },
  { id: "preview", title: "Application preview", summary: "See the running app for a branch.", icon: MonitorPlay, status: "backend-required", includes: ["Live preview", "Device sizes", "Share link"], requires: ["execution-worker", "hosting"], view: { type: "console", label: "Preview" } },
  { id: "instructions", title: "Project instructions", summary: "Standing instructions agents read before working in a repository.", icon: FileText, status: "ui-ready", includes: ["AGENTS.md / CLAUDE.md style instructions", "Edit", "Export to file"], requires: ["storage"], view: { type: "editor", docKey: "dev-instructions", placeholder: "# Project instructions\n\nDescribe conventions, commands and rules agents must follow in this repository.", fileName: "AGENTS.md" } },
  { id: "history", title: "Development missions", summary: "Past and running development work by agents.", icon: History, status: "backend-required", includes: ["Mission list", "Changes made", "Evidence"], requires: ["execution-worker", "github"], view: { type: "remote", columns: ["Mission", "Repository", "Agent", "Result", "When"], action: "Create a mission" } },
  { id: "overview", title: "Developer overview", summary: "System health, active missions, recent activity and quick actions.", icon: LayoutDashboard, status: "ui-ready", includes: ["Statistics", "Recent missions", "Quick actions"], requires: [], view: custom("developer-overview") },
  { id: "studio", title: "AI coding studio", summary: "Advanced code editor with AI assistance, file explorer and terminal.", icon: Code2, status: "backend-required", includes: ["File explorer", "Code editor", "AI assistant", "Terminal", "Problems panel"], requires: ["github", "execution-worker", "model-provider"], view: custom("coding-studio") },
  { id: "missions", title: "Development missions", summary: "Create and track autonomous development missions with 12-stage lifecycle.", icon: Target, status: "backend-required", includes: ["Create mission", "Stage tracking", "Acceptance criteria", "Budget limits"], requires: ["execution-worker", "model-provider", "github"], view: custom("dev-missions") },
  { id: "review", title: "Code review", summary: "Review pull requests, code changes and AI-generated findings.", icon: GitPullRequest, status: "backend-required", includes: ["PR review", "Code changes", "Review findings", "Approve or reject"], requires: ["github", "execution-worker"], view: custom("code-review") },
  { id: "testing", title: "Testing laboratory", summary: "Run and track tests, builds and quality checks.", icon: TestTubeDiagonal, status: "backend-required", includes: ["Test results", "Build results", "Coverage", "Failure analysis"], requires: ["execution-worker", "github"], view: custom("testing-lab") },
  { id: "bugs", title: "Bug intelligence", summary: "Track, investigate and resolve bugs from all sources.", icon: Bug, status: "backend-required", includes: ["Bug tracking", "Root cause analysis", "Fix proposals", "Verification"], requires: ["execution-worker", "github"], view: custom("bug-intelligence") },
  { id: "deployments", title: "Deployments", summary: "Deploy to production, staging and preview environments.", icon: Rocket, status: "not-configured", includes: ["Deploy", "Rollback", "Health checks", "Deployment history"], requires: ["hosting", "github"], view: custom("deployments") },
  { id: "environments", title: "Environment variables", summary: "Manage environment variables and secrets per environment.", icon: SlidersHorizontal, status: "backend-required", includes: ["Environment variables", "Secrets", "Verification status", "Rotation"], requires: ["credential-vault", "hosting"], view: custom("dev-environments") },
  { id: "factory", title: "Software factory", summary: "Generate complete applications from business objectives.", icon: Sparkles, status: "backend-required", includes: ["Blueprint generation", "Architecture planning", "Implementation", "Testing"], requires: ["execution-worker", "model-provider"], view: custom("software-factory") },
  { id: "architecture", title: "Architecture explorer", summary: "Visualize and understand system architecture, dependencies and data flow.", icon: Layers, status: "backend-required", includes: ["Component map", "Dependency graph", "Service connections", "Known issues"], requires: ["github", "execution-worker"], view: custom("architecture-explorer") },
  { id: "terminal", title: "Terminal sessions", summary: "Run commands on execution environments with full session management.", icon: Terminal, status: "backend-required", includes: ["Terminal sessions", "Command history", "Environment selection", "Session management"], requires: ["execution-worker", "terminal-session"], view: custom("terminal-sessions") },
  { id: "workers", title: "Execution environments", summary: "Manage Docker containers, VPS instances and local companions.", icon: Server, status: "backend-required", includes: ["Environment list", "Health monitoring", "Resource usage", "Connection status"], requires: ["execution-worker", "hosting"], view: custom("execution-environments") },
  { id: "recovery", title: "Recovery center", summary: "Recover from failed deployments, bugs and system issues.", icon: LifeBuoy, status: "backend-required", includes: ["Failed deployments", "Open incidents", "Rollback", "Recovery procedures"], requires: ["execution-worker", "hosting"], view: custom("recovery-center") },
  { id: "commercial", title: "Commercial readiness", summary: "Check if your application is ready for commercial launch.", icon: Wallet, status: "ui-ready", includes: ["Readiness checklist", "Missing requirements", "Launch blockers"], requires: [], view: custom("commercial-readiness") },
  { id: "activity", title: "Development activity", summary: "Timeline of all development events, missions and changes.", icon: Activity, status: "backend-required", includes: ["Event timeline", "Mission history", "Change log", "Agent activity"], requires: ["execution-worker"], view: custom("development-activity") },
  { id: "memory", title: "Development memory", summary: "Persistent memory of decisions, patterns and learnings.", icon: BrainCircuit, status: "ui-ready", includes: ["Decision log", "Pattern library", "Learned preferences", "Project context"], requires: ["storage"], view: custom("development-memory") },
  { id: "dependencies", title: "Dependencies", summary: "Track and manage project dependencies and packages.", icon: Package, status: "backend-required", includes: ["Dependency list", "Version tracking", "Security alerts", "Update recommendations"], requires: ["github", "execution-worker"], view: custom("dependencies") },
  { id: "documentation", title: "Documentation", summary: "Auto-generated and maintained project documentation.", icon: FileText, status: "backend-required", includes: ["API docs", "Architecture docs", "Onboarding guides", "Code documentation"], requires: ["github", "execution-worker"], view: custom("developer-documentation") },
  { id: "infrastructure", title: "Infrastructure connections", summary: "Connect to servers, databases and external services.", icon: Server, status: "not-configured", includes: ["Server connections", "Database connections", "Service integrations", "Health monitoring"], requires: ["hosting", "github", "execution-worker"], view: custom("infrastructure-connections") },
  { id: "settings", title: "Developer settings", summary: "Configure development preferences and policies.", icon: Settings, status: "ui-ready", includes: ["Editor preferences", "Terminal settings", "Git preferences", "Security policies"], requires: [], view: custom("developer-settings") },
];

const STUDIO: SectionDef[] = [
  { id: "index", title: "Production", summary: "Campaign workspace: brief, story, assets and exports.", icon: Clapperboard, status: "ui-ready", includes: ["Campaign overview", "Asset status", "Export queue"], requires: ["storage", "media-provider"], view: custom("studio") },
  { id: "brands", title: "Brands", summary: "Brand kits, voice and visual rules.", icon: Palette, status: "ui-ready", includes: ["Brand profiles", "Color palettes", "Typography", "Voice guidelines"], requires: ["storage"], view: { type: "board", boardKey: "studio-brands", columns: ["Draft", "Active", "Archived"], itemLabel: "brand" } },
  { id: "campaigns", title: "Campaigns", summary: "Campaigns in production, review and scheduled states.", icon: FolderKanban, status: "ui-ready", includes: ["Campaign list", "Status tracking", "Team assignment"], requires: ["storage"], view: { type: "board", boardKey: "studio-campaigns", columns: ["Planning", "Production", "Review", "Scheduled", "Published"], itemLabel: "campaign" } },
  { id: "brief", title: "Creative brief", summary: "Objectives, audience, message and constraints.", icon: FileText, status: "ui-ready", includes: ["Brief editor", "Audience definition", "Message hierarchy", "Constraints"], requires: ["storage"], view: { type: "editor", docKey: "studio-brief", placeholder: "# Creative brief\n\nDefine objectives, audience, message and constraints for this campaign.", fileName: "brief.md" } },
  { id: "storyboard", title: "Storyboard", summary: "Scenes, shots and narrative flow.", icon: GalleryHorizontalEnd, status: "ui-ready", includes: ["Scene list", "Shot descriptions", "Narrative flow", "Timing"], requires: ["storage", "media-provider"], view: { type: "board", boardKey: "studio-storyboard", columns: ["Draft", "In progress", "Review", "Approved"], itemLabel: "scene", frames: true } },
  { id: "shots", title: "Shot list", summary: "Every shot with framing, duration and asset status.", icon: ListChecks, status: "ui-ready", includes: ["Shot list", "Framing details", "Duration", "Asset status"], requires: ["storage"], view: { type: "board", boardKey: "studio-shots", columns: ["Planned", "In production", "Review", "Complete"], itemLabel: "shot" } },
  { id: "script", title: "Script", summary: "Script drafts with speaker, tone and timing.", icon: ScrollText, status: "ui-ready", includes: ["Script editor", "Speaker notes", "Tone guidance", "Timing marks"], requires: ["storage"], view: { type: "editor", docKey: "studio-script", placeholder: "# Script\n\nWrite the script with speaker, tone and timing notes.", fileName: "script.md" } },
  { id: "image", title: "Image", summary: "Generate and edit images from a brief.", icon: Image, status: "not-configured", includes: ["Image generation", "Style controls", "Iteration history"], requires: ["media-provider"], view: { type: "generator", medium: "image" } },
  { id: "video", title: "Video", summary: "Generate video clips and scenes.", icon: Video, status: "not-configured", includes: ["Video generation", "Scene composition", "Clip editing"], requires: ["media-provider"], view: { type: "generator", medium: "video" } },
  { id: "audio", title: "Audio", summary: "Music, sound effects and mix.", icon: AudioLines, status: "not-configured", includes: ["Audio generation", "Music composition", "Sound effects", "Mixing"], requires: ["media-provider"], view: { type: "generator", medium: "audio" } },
  { id: "voice", title: "Voice", summary: "Voice-over generation and cloning controls.", icon: Mic, status: "not-configured", includes: ["Voice generation", "Voice cloning", "Tone controls", "Pronunciation"], requires: ["media-provider"], view: { type: "generator", medium: "voice" } },
  { id: "reels", title: "Reels", summary: "Short-form vertical video assembly.", icon: Radio, status: "not-configured", includes: ["Reel assembly", "Vertical format", "Caption overlay", "Music sync"], requires: ["media-provider"], view: { type: "generator", medium: "reel" } },
  { id: "carousels", title: "Carousels", summary: "Multi-slide carousels for social.", icon: GalleryHorizontalEnd, status: "ui-ready", includes: ["Carousel builder", "Slide ordering", "Text overlay", "Brand consistency"], requires: ["storage"], view: { type: "board", boardKey: "studio-carousels", columns: ["Draft", "In design", "Review", "Scheduled"], itemLabel: "carousel" } },
  { id: "timeline", title: "Timeline", summary: "Multi-track editor for video, audio, captions and graphics.", icon: Film, status: "backend-required", includes: ["Multi-track timeline", "Clip editing", "Caption sync", "Graphics overlay"], requires: ["media-provider", "storage"], view: custom("timeline") },
  { id: "subtitles", title: "Subtitles", summary: "Captions, translations and styles.", icon: Captions, status: "ui-ready", includes: ["Subtitle editor", "Translation", "Style controls", "Timing"], requires: ["storage"], view: { type: "editor", docKey: "studio-subtitles", placeholder: "# Subtitles\n\nAdd captions, translations and style controls.", fileName: "subtitles.srt" } },
  { id: "assets", title: "Asset library", summary: "Every generated and uploaded asset with provenance.", icon: Library, status: "backend-required", includes: ["Asset library", "Provenance tracking", "Search and filter", "Download"], requires: ["storage"], view: { type: "remote", columns: ["Asset", "Type", "Source", "Created", "Status"], action: "Upload asset" } },
  { id: "review", title: "Review & quality", summary: "Approval chain, quality scores and revision requests.", icon: ShieldCheck, status: "backend-required", includes: ["Review queue", "Quality scores", "Revision requests", "Approval history"], requires: ["storage"], view: { type: "remote", columns: ["Asset", "Reviewer", "Quality score", "Status", "Feedback"], action: "Start review" } },
  { id: "export", title: "Export center", summary: "Render final deliverables in every format.", icon: FileDown, status: "backend-required", includes: ["Export queue", "Format selection", "Quality settings", "Download links"], requires: ["execution-worker", "storage"], view: { type: "remote", columns: ["Export", "Format", "Quality", "Status", "Download"], action: "Start export" } },
  { id: "calendar", title: "Publishing calendar", summary: "Schedule posts across channels.", icon: CalendarDays, status: "ui-ready", includes: ["Calendar view", "Post scheduling", "Channel selection", "Best time suggestions"], requires: ["storage"], view: { type: "board", boardKey: "studio-calendar", columns: ["Draft", "Scheduled", "Published", "Failed"], itemLabel: "post" } },
  { id: "channels", title: "Social channels", summary: "Connected accounts and publish status.", icon: Share2, status: "not-configured", includes: ["Channel connections", "Publish status", "Account health"], requires: ["social-channel"], view: { type: "remote", columns: ["Channel", "Account", "Status", "Last publish", "Health"], action: "Connect channel" } },
];

const AUTOMATION: SectionDef[] = [
  { id: "index", title: "AI employees", summary: "Agents with role, skills, permissions and performance.", icon: Bot, status: "backend-required", includes: ["Employee directory", "Role assignment", "Skill mapping", "Performance metrics"], requires: ["agent-runtime", "model-provider"], view: custom("agents") },
  { id: "missions", title: "Mission control", summary: "Active missions, queues and blockers.", icon: Target, status: "backend-required", includes: ["Mission queue", "Active missions", "Blockers", "Progress tracking"], requires: ["execution-worker", "model-provider"], view: custom("missions") },
  { id: "schedules", title: "Scheduled tasks", summary: "Recurring jobs with time zone and history.", icon: Clock, status: "backend-required", includes: ["Schedule list", "Time zone", "Run history", "Edit schedule"], requires: ["execution-worker"], view: { type: "remote", columns: ["Task", "Schedule", "Time zone", "Last run", "Next run"], action: "Create schedule" } },
  { id: "library", title: "Automation library", summary: "Templates for common workflows.", icon: Library, status: "not-configured", includes: ["Template library", "Workflow templates", "Import workflow"], requires: ["n8n"], view: { type: "remote", columns: ["Template", "Category", "Complexity", "Popularity", "Import"], action: "Connect n8n" } },
  { id: "triggers", title: "Event triggers", summary: "Webhooks, schedules and file events that start work.", icon: Zap, status: "backend-required", includes: ["Trigger list", "Webhook configuration", "Event filters", "Test trigger"], requires: ["execution-worker"], view: { type: "remote", columns: ["Trigger", "Event", "Conditions", "Last fired", "Status"], action: "Create trigger" } },
  { id: "history", title: "Execution history", summary: "Every run with inputs, outputs and cost.", icon: History, status: "backend-required", includes: ["Run history", "Inputs and outputs", "Cost tracking", "Export logs"], requires: ["execution-worker"], view: { type: "remote", columns: ["Run", "Trigger", "Duration", "Cost", "Status"], action: "View history" } },
  { id: "recovery", title: "Recovery & intervention", summary: "Failed runs, retries and human takeover.", icon: RefreshCcw, status: "backend-required", includes: ["Failed runs", "Retry options", "Human takeover", "Recovery procedures"], requires: ["execution-worker"], view: { type: "remote", columns: ["Run", "Failure reason", "Retry count", "Recovery action", "Status"], action: "View failures" } },
  { id: "browser", title: "Browser control", summary: "Cloud browser sessions the AI can operate.", icon: Globe, status: "not-configured", includes: ["Browser sessions", "Live view", "Action log", "Take over"], requires: ["browser"], view: custom("session-browser") },
  { id: "computer", title: "Computer control", summary: "Desktop apps through the companion app.", icon: Monitor, status: "not-configured", includes: ["Computer sessions", "App control", "Screen sharing", "Emergency stop"], requires: ["desktop-companion"], view: custom("session-computer") },
  { id: "phone", title: "Phone control", summary: "Mobile notifications and device actions.", icon: Smartphone, status: "not-configured", includes: ["Phone sessions", "Notification control", "Device actions", "Platform limits"], requires: ["mobile-companion"], view: custom("session-phone") },
  { id: "muse", title: "MUSE & external agents", summary: "Route work to MUSE and other agents.", icon: Users, status: "not-configured", includes: ["External agent connections", "Mission routing", "Result reporting"], requires: ["muse"], view: custom("muse") },
];

const CONTROL: SectionDef[] = [
  { id: "index", title: "System overview", summary: "Connections, models, agents, usage and health.", icon: LayoutDashboard, status: "ui-ready", includes: ["System health", "Connection status", "Usage overview", "Quick actions"], requires: [], view: custom("control-home") },
  { id: "connections", title: "Connections", summary: "Every connection with verification, scopes and sync.", icon: Plug, status: "integration-pending", includes: ["Connection list", "Verification status", "Scopes", "Sync status"], requires: ["credential-vault", "connection-gateway"], view: custom("connections") },
  { id: "mcp", title: "MCP servers", summary: "Installed MCP servers and their tool permissions.", icon: Wrench, status: "integration-pending", includes: ["MCP server list", "Tool permissions", "Server health"], requires: ["connection-gateway", "desktop-companion"], view: custom("mcp") },
  { id: "import", title: "Claude configuration import", summary: "Import an existing Claude Desktop configuration.", icon: FileDown, status: "ui-ready", includes: ["Configuration import", "Format detection", "Validation"], requires: ["connection-gateway"], view: custom("config-import") },
  { id: "skills", title: "Skills", summary: "Reusable procedures Omni can run.", icon: Puzzle, status: "integration-pending", includes: ["Skill list", "Skill editor", "Version history", "Activation"], requires: ["agent-runtime", "package-inspector"], view: custom("skills") },
  { id: "plugins", title: "Plugins", summary: "Bundles of skills, tools and UI.", icon: Boxes, status: "integration-pending", includes: ["Plugin list", "Plugin editor", "Component management", "Dependencies"], requires: ["agent-runtime", "package-inspector"], view: custom("plugins") },
  { id: "models", title: "Model registry", summary: "Available models, capabilities, limits and cost.", icon: BrainCircuit, status: "backend-required", includes: ["Model list", "Capabilities", "Limits", "Cost tracking"], requires: ["model-provider", "connection-gateway"], view: custom("models") },
  { id: "credentials", title: "Credentials", summary: "Stored credentials, never shown after saving.", icon: KeyRound, status: "backend-required", includes: ["Credential list", "Add credential", "Rotation", "Revocation"], requires: ["credential-vault", "sign-in"], view: custom("credentials") },
  { id: "usage", title: "Usage & budgets", summary: "Spend, quotas and alerts per provider and project.", icon: Wallet, status: "backend-required", includes: ["Usage tracking", "Budget limits", "Alerts", "Cost analysis"], requires: ["model-gateway"], view: custom("usage") },
  { id: "security", title: "Security center", summary: "Secret scanning, permissions and risky actions.", icon: ShieldCheck, status: "ui-ready", includes: ["Secret scanning", "Permission policies", "Risk assessment", "Audit trail"], requires: ["sign-in", "credential-vault"], view: custom("security") },
  { id: "audit", title: "Audit log", summary: "Who did what, when and from where.", icon: ScrollText, status: "backend-required", includes: ["Audit events", "User actions", "System changes", "Export log"], requires: ["storage", "sign-in"], view: { type: "remote", columns: ["Event", "User", "Action", "Target", "Time"], action: "View log" } },
  { id: "permissions", title: "Permission policies", summary: "What agents may do without asking.", icon: Lock, status: "ui-ready", includes: ["Permission rules", "Agent restrictions", "Approval requirements"], requires: ["agent-runtime"], view: custom("policies") },
  { id: "infrastructure", title: "Infrastructure", summary: "Workers, browsers, phones and hosting health.", icon: HardDrive, status: "not-configured", includes: ["Infrastructure list", "Health monitoring", "Resource usage", "Alerts"], requires: ["hosting", "execution-worker"], view: { type: "remote", columns: ["Resource", "Type", "Status", "Usage", "Last check"], action: "View infrastructure" } },
  { id: "settings", title: "Settings", summary: "Appearance, notifications, privacy and data.", icon: Settings, status: "ui-ready", includes: ["Appearance", "Notifications", "Privacy", "Data management"], requires: [], view: custom("settings") },
  { id: "gateway", title: "Gateway", summary: "Central model gateway: routing, fallbacks, usage, credentials.", icon: Network, status: "backend-required", includes: ["Model routing", "Fallback chains", "Usage tracking", "Credential management"], requires: ["model-gateway", "model-provider", "credential-vault"], view: custom("gateway") },
];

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
