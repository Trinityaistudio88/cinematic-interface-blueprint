/**
 * Universal capability and command registry. The command palette, slash commands,
 * @ references and the mode selector all resolve through this one registry, so there
 * is a single intelligence surface rather than a separate engine per feature.
 */
import type { RequirementId } from "./requirements";

export const MODES = [
  { id: "auto", label: "Auto", hint: "Choose the best mode from what you write." },
  { id: "ask", label: "Ask", hint: "Conversation, explanations and brainstorming." },
  { id: "research", label: "Research", hint: "Find sources, compare and report with evidence." },
  { id: "create", label: "Create", hint: "Documents, artifacts, images and concepts." },
  { id: "build", label: "Build", hint: "Software, websites and repositories." },
  { id: "execute", label: "Execute", hint: "Carry out authorized tool actions." },
  {
    id: "mission",
    label: "Mission",
    hint: "Multi-step objectives that continue in the background.",
  },
  { id: "computer", label: "Computer", hint: "Operate an authorized desktop." },
  { id: "browser", label: "Browser", hint: "Operate an authorized browser." },
  { id: "proactive", label: "Proactive", hint: "Watch approved events and suggest or start work." },
  { id: "voice", label: "Voice", hint: "Hands-free conversation." },
] as const;
export type ModeId = (typeof MODES)[number]["id"];

export interface Capability {
  id: string;
  label: string;
  summary: string;
  mode: Exclude<ModeId, "auto">;
  /** Where the capability lives in the app. */
  env: string;
  section: string | null;
  requires: RequirementId[];
}

export const CAPABILITY_REGISTRY: Capability[] = [
  {
    id: "conversation",
    label: "Conversation",
    summary: "Talk with a connected model.",
    mode: "ask",
    env: "intelligence",
    section: null,
    requires: ["model-provider", "model-gateway"],
  },
  {
    id: "research",
    label: "Research",
    summary: "Evidence-based research with sources.",
    mode: "research",
    env: "intelligence",
    section: null,
    requires: ["model-provider", "model-gateway"],
  },
  {
    id: "software-build",
    label: "Build software",
    summary: "Plan and implement code changes.",
    mode: "build",
    env: "developer",
    section: null,
    requires: ["github", "model-provider", "execution-worker"],
  },
  {
    id: "code-edit",
    label: "Code",
    summary: "Read and edit repository files.",
    mode: "build",
    env: "developer",
    section: null,
    requires: ["github"],
  },
  {
    id: "browser-control",
    label: "Browser control",
    summary: "Operate an authorized browser.",
    mode: "browser",
    env: "automation",
    section: "browser",
    requires: ["cloud-browser"],
  },
  {
    id: "computer-control",
    label: "Computer control",
    summary: "Operate a paired computer.",
    mode: "computer",
    env: "automation",
    section: "computer",
    requires: ["desktop-companion"],
  },
  {
    id: "phone-control",
    label: "Phone control",
    summary: "Use supported phone actions.",
    mode: "execute",
    env: "automation",
    section: "phone",
    requires: ["mobile-companion"],
  },
  {
    id: "artifact",
    label: "Artifact",
    summary: "Create a document, page or code artifact.",
    mode: "create",
    env: "intelligence",
    section: "artifacts",
    requires: [],
  },
  {
    id: "skill",
    label: "Skills",
    summary: "Add or use a skill.",
    mode: "execute",
    env: "control",
    section: "skills",
    requires: [],
  },
  {
    id: "plugin",
    label: "Plugins",
    summary: "Add or manage a plugin.",
    mode: "execute",
    env: "control",
    section: "plugins",
    requires: [],
  },
  {
    id: "connect",
    label: "Connect a service",
    summary: "Open the connection wizard.",
    mode: "execute",
    env: "control",
    section: "connections",
    requires: [],
  },
  {
    id: "agent",
    label: "AI employees",
    summary: "Create or assign an agent.",
    mode: "mission",
    env: "automation",
    section: null,
    requires: [],
  },
  {
    id: "mission",
    label: "Mission",
    summary: "Start a persistent multi-step objective.",
    mode: "mission",
    env: "automation",
    section: "missions",
    requires: ["execution-worker", "model-provider"],
  },
  {
    id: "automation",
    label: "Automation",
    summary: "Build or run a workflow.",
    mode: "execute",
    env: "automation",
    section: "library",
    requires: ["n8n"],
  },
  {
    id: "video",
    label: "Video",
    summary: "Generate or edit video.",
    mode: "create",
    env: "studio",
    section: "video",
    requires: ["media-provider"],
  },
  {
    id: "reel",
    label: "Reel",
    summary: "Produce a vertical reel.",
    mode: "create",
    env: "studio",
    section: "reels",
    requires: ["media-provider"],
  },
  {
    id: "image",
    label: "Image",
    summary: "Generate or edit images.",
    mode: "create",
    env: "studio",
    section: "image",
    requires: ["media-provider"],
  },
  {
    id: "memory",
    label: "Memory",
    summary: "Save or recall memory.",
    mode: "ask",
    env: "intelligence",
    section: "memory",
    requires: [],
  },
  {
    id: "schedule",
    label: "Schedule",
    summary: "Run something later or on repeat.",
    mode: "mission",
    env: "automation",
    section: "schedules",
    requires: ["execution-worker"],
  },
  {
    id: "review",
    label: "Review",
    summary: "Review changes awaiting your decision.",
    mode: "execute",
    env: "command",
    section: "approvals",
    requires: [],
  },
  {
    id: "deploy",
    label: "Deploy",
    summary: "Ship a project to hosting.",
    mode: "build",
    env: "developer",
    section: "deployments",
    requires: ["hosting", "github"],
  },
];

export interface SlashCommand {
  command: string;
  capabilityId: string;
}

export const SLASH_COMMANDS: SlashCommand[] = [
  { command: "/chat", capabilityId: "conversation" },
  { command: "/research", capabilityId: "research" },
  { command: "/build", capabilityId: "software-build" },
  { command: "/code", capabilityId: "code-edit" },
  { command: "/browser", capabilityId: "browser-control" },
  { command: "/computer", capabilityId: "computer-control" },
  { command: "/phone", capabilityId: "phone-control" },
  { command: "/artifact", capabilityId: "artifact" },
  { command: "/skill", capabilityId: "skill" },
  { command: "/plugin", capabilityId: "plugin" },
  { command: "/connect", capabilityId: "connect" },
  { command: "/agent", capabilityId: "agent" },
  { command: "/mission", capabilityId: "mission" },
  { command: "/automate", capabilityId: "automation" },
  { command: "/video", capabilityId: "video" },
  { command: "/reel", capabilityId: "reel" },
  { command: "/image", capabilityId: "image" },
  { command: "/memory", capabilityId: "memory" },
  { command: "/schedule", capabilityId: "schedule" },
  { command: "/review", capabilityId: "review" },
  { command: "/deploy", capabilityId: "deploy" },
];

export function getCapability(id: string): Capability | undefined {
  return CAPABILITY_REGISTRY.find((capability) => capability.id === id);
}

/** Resolve a typed slash command ("/build fix the header") to its registered capability. */
export function resolveSlashCommand(input: string): Capability | undefined {
  const token = input.trim().split(/\s+/)[0]?.toLowerCase();
  if (!token?.startsWith("/")) return undefined;
  const match = SLASH_COMMANDS.find((entry) => entry.command === token);
  return match ? getCapability(match.capabilityId) : undefined;
}

/** Slash commands whose name starts with the typed fragment, for autocomplete. */
export function suggestSlashCommands(
  fragment: string,
): Array<SlashCommand & { capability: Capability }> {
  const needle = fragment.toLowerCase();
  const out: Array<SlashCommand & { capability: Capability }> = [];
  for (const entry of SLASH_COMMANDS) {
    const capability = getCapability(entry.capabilityId);
    if (capability && entry.command.startsWith(needle)) out.push({ ...entry, capability });
  }
  return out;
}

/** Pick a mode from plain text when the selector is on Auto. Manual choice always wins. */
export function inferMode(text: string): Exclude<ModeId, "auto"> {
  const slash = resolveSlashCommand(text);
  if (slash) return slash.mode;
  const t = text.toLowerCase();
  if (/\b(research|sources?|compare|find out|investigate)\b/.test(t)) return "research";
  if (/\b(build|code|implement|fix|refactor|repo|deploy|website|app)\b/.test(t)) return "build";
  if (/\b(browser|open the site|navigate to|web page)\b/.test(t)) return "browser";
  if (/\b(every day|every week|monitor|keep an eye|whenever)\b/.test(t)) return "proactive";
  if (/\b(mission|in the background|step by step until)\b/.test(t)) return "mission";
  if (/\b(write|draft|design|create|generate|image|video|reel|script)\b/.test(t)) return "create";
  if (/\b(send|run|execute|schedule|publish|post)\b/.test(t)) return "execute";
  return "ask";
}

export const MENTION_TYPES = [
  "Agents",
  "Projects",
  "Skills",
  "Plugins",
  "Artifacts",
  "Conversations",
  "Services",
  "Memory",
] as const;
export type MentionType = (typeof MENTION_TYPES)[number];
