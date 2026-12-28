/** Section registry for TRINITY OMNI environments. */

export type SectionView =
  | { type: "remote" }
  | { type: "console" }
  | { type: "editor" }
  | { type: "board" }
  | { type: "generator" }
  | { type: "custom"; key: string };

export interface Section {
  id: string;
  name: string;
  description: string;
  view: SectionView;
  requires: string[];
}

export interface Environment {
  id: string;
  name: string;
  description: string;
  icon: string;
  primarySections: string[];
  sections: Section[];
}

const custom = (key: string): SectionView => ({ type: "custom", key });

/* ---------- Omni Command ---------- */

const COMMAND: Section[] = [
  { id: "index", name: "Command center", description: "Your command center for everything.", view: custom("command-home"), requires: [] },
  { id: "jarvis", name: "JARVIS", description: "Conversational AI interface.", view: custom("jarvis"), requires: ["model-provider", "model-gateway"] },
  { id: "proactive", name: "Proactive intelligence", description: "AI that anticipates your needs.", view: custom("proactive"), requires: ["execution-worker", "model-provider"] },
  { id: "projects", name: "Projects", description: "Organize your work.", view: custom("projects"), requires: ["persistent-storage"] },
  { id: "approvals", name: "Approvals & safety", description: "Review and approve AI actions.", view: custom("approvals"), requires: ["execution-worker"] },
  { id: "activity", name: "Execution activity", description: "Monitor AI activity.", view: custom("activity"), requires: ["execution-worker"] },
];

/* ---------- Omni Intelligence ---------- */

const INTELLIGENCE: Section[] = [
  { id: "index", name: "Workspace", description: "AI workspace for research and analysis.", view: custom("intelligence"), requires: ["model-provider", "model-gateway"] },
  { id: "artifacts", name: "Artifacts", description: "Generated content and documents.", view: custom("artifacts"), requires: ["persistent-storage"] },
  { id: "compare", name: "Model comparison", description: "Compare AI model outputs.", view: custom("compare"), requires: ["model-provider", "model-gateway"] },
  { id: "branches", name: "Conversation branches", description: "Explore different conversation paths.", view: { type: "remote" }, requires: ["model-provider", "persistent-storage"] },
  { id: "memory", name: "Memory & context", description: "AI memory and context management.", view: custom("memory"), requires: ["persistent-storage"] },
];

/* ---------- Omni Developer ---------- */

const DEVELOPER: Section[] = [
  { id: "index", name: "Workbench", description: "Your development command center.", view: custom("workbench"), requires: ["github", "execution-worker"] },
  { id: "repositories", name: "Repositories", description: "Connect and manage code repositories.", view: { type: "remote" }, requires: ["github"] },
  { id: "pull-requests", name: "Pull requests", description: "Review and manage pull requests.", view: { type: "remote" }, requires: ["github"] },
  { id: "issues", name: "Issues", description: "Track and manage issues.", view: { type: "remote" }, requires: ["github"] },
  { id: "builds", name: "Builds & tests", description: "Run builds and tests.", view: { type: "console" }, requires: ["execution-worker", "github"] },
  { id: "preview", name: "Application preview", description: "Preview your application.", view: { type: "console" }, requires: ["execution-worker", "hosting"] },
  { id: "instructions", name: "Project instructions", description: "Define project-specific instructions.", view: { type: "editor" }, requires: ["persistent-storage"] },
  { id: "history", name: "Development missions", description: "Track development missions.", view: { type: "remote" }, requires: ["execution-worker", "github"] },
  { id: "overview", name: "Developer overview", description: "High-level development status.", view: custom("developer-overview"), requires: ["github", "execution-worker"] },
  { id: "studio", name: "Coding studio", description: "AI-powered coding environment.", view: custom("coding-studio"), requires: ["execution-worker", "github"] },
  { id: "missions", name: "Development missions", description: "Plan and execute development missions.", view: custom("dev-missions"), requires: ["execution-worker", "model-provider"] },
  { id: "review", name: "Code review", description: "AI-assisted code review.", view: custom("code-review"), requires: ["execution-worker", "model-provider"] },
  { id: "testing", name: "Testing lab", description: "Comprehensive testing environment.", view: custom("testing-lab"), requires: ["execution-worker"] },
  { id: "bugs", name: "Bug intelligence", description: "Track and analyze bugs.", view: custom("bug-intelligence"), requires: ["model-provider", "persistent-storage"] },
  { id: "deployments", name: "Deployments", description: "Manage deployments.", view: custom("deployments"), requires: ["hosting", "github"] },
  { id: "environments", name: "Developer environments", description: "Manage development environments.", view: custom("dev-environments"), requires: ["credential-vault", "execution-worker"] },
  { id: "factory", name: "Software factory", description: "Automated software generation.", view: custom("software-factory"), requires: ["execution-worker", "model-provider"] },
  { id: "architecture", name: "Architecture explorer", description: "Explore system architecture.", view: custom("architecture-explorer"), requires: ["execution-worker", "persistent-storage"] },
  { id: "terminal", name: "Terminal sessions", description: "Interactive terminal sessions.", view: custom("terminal-sessions"), requires: ["execution-worker"] },
  { id: "workers", name: "Execution environments", description: "Manage execution environments.", view: custom("execution-environments"), requires: ["execution-worker", "credential-vault"] },
  { id: "recovery", name: "Recovery center", description: "Recovery and rollback tools.", view: custom("recovery-center"), requires: ["execution-worker", "persistent-storage"] },
  { id: "commercial", name: "Commercial readiness", description: "Check commercial readiness.", view: custom("commercial-readiness"), requires: ["model-provider", "execution-worker"] },
  { id: "activity", name: "Development activity", description: "Monitor development activity.", view: custom("development-activity"), requires: ["execution-worker", "persistent-storage"] },
  { id: "memory", name: "Development memory", description: "AI memory for development.", view: custom("development-memory"), requires: ["model-provider", "persistent-storage"] },
  { id: "dependencies", name: "Dependencies", description: "Manage project dependencies.", view: custom("dependencies"), requires: ["github"] },
  { id: "documentation", name: "Developer documentation", description: "Generate and manage documentation.", view: custom("developer-documentation"), requires: ["model-provider", "persistent-storage"] },
  { id: "infrastructure", name: "Infrastructure connections", description: "Connect to infrastructure services.", view: custom("infrastructure-connections"), requires: ["hosting", "execution-worker"] },
  { id: "settings", name: "Developer settings", description: "Configure developer environment.", view: custom("developer-settings"), requires: [] },
];

/* ---------- Omni Studio ---------- */

const STUDIO: Section[] = [
  { id: "index", name: "Production", description: "Creative production studio.", view: custom("studio"), requires: ["persistent-storage", "media-provider"] },
  { id: "brands", name: "Brands", description: "Manage brand assets.", view: { type: "board" }, requires: ["persistent-storage"] },
  { id: "campaigns", name: "Campaigns", description: "Plan marketing campaigns.", view: { type: "board" }, requires: ["persistent-storage"] },
  { id: "brief", name: "Creative brief", description: "Define creative requirements.", view: { type: "editor" }, requires: ["persistent-storage"] },
  { id: "storyboard", name: "Storyboard", description: "Visualize your story.", view: { type: "board" }, requires: ["persistent-storage", "media-provider"] },
  { id: "shots", name: "Shot list", description: "Plan video shots.", view: { type: "board" }, requires: ["persistent-storage"] },
  { id: "script", name: "Script", description: "Write scripts.", view: { type: "editor" }, requires: ["persistent-storage"] },
  { id: "image", name: "Image", description: "Generate images.", view: { type: "generator" }, requires: ["media-provider"] },
  { id: "video", name: "Video", description: "Generate videos.", view: { type: "generator" }, requires: ["media-provider"] },
  { id: "audio", name: "Audio", description: "Generate audio.", view: { type: "generator" }, requires: ["media-provider"] },
  { id: "voice", name: "Voice", description: "Generate voice.", view: { type: "generator" }, requires: ["media-provider"] },
  { id: "reels", name: "Reels", description: "Create social media reels.", view: { type: "generator" }, requires: ["media-provider"] },
  { id: "carousels", name: "Carousels", description: "Create social media carousels.", view: { type: "board" }, requires: ["persistent-storage"] },
  { id: "timeline", name: "Timeline", description: "Edit video timeline.", view: custom("timeline"), requires: ["media-provider", "persistent-storage"] },
  { id: "subtitles", name: "Subtitles", description: "Add subtitles.", view: { type: "editor" }, requires: ["persistent-storage"] },
  { id: "assets", name: "Asset library", description: "Manage creative assets.", view: { type: "remote" }, requires: ["persistent-storage"] },
  { id: "review", name: "Review & quality", description: "Review creative work.", view: { type: "remote" }, requires: ["persistent-storage"] },
  { id: "export", name: "Export center", description: "Export creative work.", view: { type: "remote" }, requires: ["execution-worker", "persistent-storage"] },
  { id: "calendar", name: "Publishing calendar", description: "Schedule content publishing.", view: { type: "board" }, requires: ["persistent-storage", "social-channel"] },
  { id: "channels", name: "Social channels", description: "Connect social media channels.", view: { type: "remote" }, requires: ["social-channel"] },
];

/* ---------- Omni Automation ---------- */

const AUTOMATION: Section[] = [
  { id: "index", name: "AI employees", description: "Manage AI employees.", view: custom("agents"), requires: ["agent-runtime", "model-provider"] },
  { id: "missions", name: "Mission control", description: "Control AI missions.", view: custom("missions"), requires: ["execution-worker", "model-provider"] },
  { id: "schedules", name: "Scheduled tasks", description: "Schedule automated tasks.", view: { type: "remote" }, requires: ["execution-worker"] },
  { id: "library", name: "Automation library", description: "Browse automation templates.", view: { type: "remote" }, requires: ["n8n"] },
  { id: "triggers", name: "Event triggers", description: "Set up event triggers.", view: { type: "remote" }, requires: ["execution-worker"] },
  { id: "history", name: "Execution history", description: "View execution history.", view: { type: "remote" }, requires: ["execution-worker"] },
  { id: "recovery", name: "Recovery & intervention", description: "Recover from failures.", view: { type: "remote" }, requires: ["execution-worker"] },
  { id: "browser", name: "Browser control", description: "Control web browsers.", view: custom("session-browser"), requires: ["browser"] },
  { id: "computer", name: "Computer control", description: "Control your computer.", view: custom("session-computer"), requires: ["desktop-companion"] },
  { id: "phone", name: "Phone control", description: "Control your phone.", view: custom("session-phone"), requires: ["mobile-companion"] },
  { id: "muse", name: "MUSE & external agents", description: "Connect external AI agents.", view: custom("muse"), requires: ["muse"] },
];

/* ---------- Omni Control ---------- */

const CONTROL: Section[] = [
  { id: "index", name: "System overview", description: "System status and health.", view: custom("control-home"), requires: [] },
  { id: "connections", name: "Connections", description: "Manage service connections.", view: custom("connections"), requires: ["credential-vault", "connection-gateway"] },
  { id: "mcp", name: "MCP servers", description: "Manage MCP servers.", view: custom("mcp"), requires: ["connection-gateway", "desktop-companion"] },
  { id: "import", name: "Claude configuration import", description: "Import Claude configuration.", view: custom("config-import"), requires: ["connection-gateway"] },
  { id: "skills", name: "Skills", description: "Manage AI skills.", view: custom("skills"), requires: ["agent-runtime", "package-inspector"] },
  { id: "plugins", name: "Plugins", description: "Manage plugins.", view: custom("plugins"), requires: ["agent-runtime", "package-inspector"] },
  { id: "models", name: "Model registry", description: "Manage AI models.", view: custom("models"), requires: ["model-provider", "connection-gateway"] },
  { id: "credentials", name: "Credentials", description: "Manage credentials.", view: custom("credentials"), requires: ["credential-vault", "sign-in"] },
  { id: "usage", name: "Usage & budgets", description: "Monitor usage and budgets.", view: custom("usage"), requires: ["model-gateway"] },
  { id: "security", name: "Security center", description: "Security settings and monitoring.", view: custom("security"), requires: ["sign-in", "credential-vault"] },
  { id: "audit", name: "Audit log", description: "View audit logs.", view: { type: "remote" }, requires: ["persistent-storage", "sign-in"] },
  { id: "permissions", name: "Permission policies", description: "Manage permissions.", view: custom("policies"), requires: ["agent-runtime"] },
  { id: "infrastructure", name: "Infrastructure", description: "Manage infrastructure.", view: { type: "remote" }, requires: ["hosting", "execution-worker"] },
  { id: "settings", name: "Settings", description: "System settings.", view: custom("settings"), requires: [] },
  { id: "gateway", name: "Gateway", description: "Model gateway configuration.", view: custom("gateway"), requires: ["model-gateway", "model-provider", "credential-vault"] },
];

export const ENVIRONMENTS: Environment[] = [
  {
    id: "command",
    name: "Omni Command",
    description: "Your central command center",
    icon: "Command",
    primarySections: ["index", "jarvis", "projects", "approvals"],
    sections: COMMAND,
  },
  {
    id: "intelligence",
    name: "Omni Intelligence",
    description: "AI workspace and research",
    icon: "Brain",
    primarySections: ["index", "artifacts", "compare", "memory"],
    sections: INTELLIGENCE,
  },
  {
    id: "developer",
    name: "Omni Developer",
    description: "Development environment",
    icon: "Code",
    primarySections: ["index", "repositories", "pull-requests", "terminal", "deployments"],
    sections: DEVELOPER,
  },
  {
    id: "studio",
    name: "Omni Studio",
    description: "Creative production",
    icon: "Palette",
    primarySections: ["index", "brands", "campaigns", "timeline"],
    sections: STUDIO,
  },
  {
    id: "automation",
    name: "Omni Automation",
    description: "Automate your work",
    icon: "Zap",
    primarySections: ["index", "missions", "schedules", "triggers"],
    sections: AUTOMATION,
  },
  {
    id: "control",
    name: "Omni Control",
    description: "System control and settings",
    icon: "Settings",
    primarySections: ["index", "connections", "models", "security"],
    sections: CONTROL,
  },
];

export function getEnvironment(id: string): Environment | undefined {
  return ENVIRONMENTS.find((e) => e.id === id);
}

export function getSection(envId: string, sectionId: string): Section | undefined {
  return getEnvironment(envId)?.sections.find((s) => s.id === sectionId);
}
