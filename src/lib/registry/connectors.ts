/**
 * Universal connector registry: one model for every provider.
 * Templates describe how to connect; PROTOCOL_FIELDS decides which wizard fields a
 * protocol needs, so the wizard asks only for what is required.
 */
import type { AuthMethod, Capability, Protocol } from "@/lib/contracts";

export const WIZARD_FIELDS = [
  "name",
  "baseUrl",
  "authMethod",
  "credential",
  "command",
  "specUrl",
  "events",
  "modelDiscovery",
  "toolDiscovery",
  "capabilities",
  "scopes",
  "timeout",
  "retry",
  "budget",
] as const;
export type WizardField = (typeof WIZARD_FIELDS)[number];

export const PROTOCOL_META: Record<Protocol, { label: string; summary: string; cloud: boolean }> = {
  "openai-compatible": {
    label: "OpenAI-compatible API",
    summary: "Any provider that speaks the OpenAI API format.",
    cloud: true,
  },
  "anthropic-compatible": {
    label: "Anthropic-compatible API",
    summary: "Any provider that speaks the Anthropic Messages format.",
    cloud: true,
  },
  "mcp-remote": {
    label: "Remote MCP server",
    summary: "A hosted MCP server reached over streamable HTTP.",
    cloud: true,
  },
  "mcp-stdio": {
    label: "Local MCP server",
    summary: "A local command run through an authorized execution bridge.",
    cloud: false,
  },
  rest: { label: "REST API", summary: "A custom HTTP API.", cloud: true },
  openapi: {
    label: "OpenAPI definition",
    summary: "An API described by an OpenAPI document.",
    cloud: true,
  },
  oauth: {
    label: "Account sign-in (OAuth)",
    summary: "Sign in at the provider and approve permissions.",
    cloud: true,
  },
  webhook: { label: "Webhook", summary: "Receive events from another service.", cloud: true },
  n8n: { label: "n8n", summary: "Workflows and triggers from an n8n instance.", cloud: true },
  "external-agent": {
    label: "External AI agent",
    summary: "An AI worker that runs outside Trinity Omni.",
    cloud: true,
  },
  "custom-execution": {
    label: "Custom execution provider",
    summary: "Your own worker for running tasks.",
    cloud: true,
  },
  companion: {
    label: "Companion app",
    summary: "A paired desktop or mobile app.",
    cloud: false,
  },
};

const COMMON_TAIL: WizardField[] = ["timeout", "retry"];

export const PROTOCOL_FIELDS: Record<Protocol, WizardField[]> = {
  "openai-compatible": [
    "name",
    "baseUrl",
    "authMethod",
    "credential",
    "modelDiscovery",
    "capabilities",
    ...COMMON_TAIL,
    "budget",
  ],
  "anthropic-compatible": [
    "name",
    "baseUrl",
    "authMethod",
    "credential",
    "modelDiscovery",
    "capabilities",
    ...COMMON_TAIL,
    "budget",
  ],
  "mcp-remote": ["name", "baseUrl", "authMethod", "credential", "toolDiscovery", "scopes", ...COMMON_TAIL],
  "mcp-stdio": ["name", "command", "toolDiscovery", "scopes", "timeout"],
  rest: ["name", "baseUrl", "authMethod", "credential", "scopes", ...COMMON_TAIL],
  openapi: ["name", "specUrl", "baseUrl", "authMethod", "credential", "toolDiscovery", "scopes", ...COMMON_TAIL],
  oauth: ["name", "scopes"],
  webhook: ["name", "events", "authMethod", "credential"],
  n8n: ["name", "baseUrl", "authMethod", "credential", "toolDiscovery", ...COMMON_TAIL],
  "external-agent": ["name", "baseUrl", "authMethod", "credential", "capabilities", "scopes", ...COMMON_TAIL, "budget"],
  "custom-execution": ["name", "baseUrl", "authMethod", "credential", "scopes", ...COMMON_TAIL, "budget"],
  companion: ["name", "scopes"],
};

/** The wizard fields a protocol needs, in order. */
export function fieldsForProtocol(protocol: Protocol): WizardField[] {
  return PROTOCOL_FIELDS[protocol];
}

export const AUTH_LABELS: Record<AuthMethod, string> = {
  "api-key": "API key",
  "bearer-token": "Bearer token",
  oauth: "OAuth sign-in",
  "personal-access-token": "Personal access token",
  "service-account": "Service account",
  "pairing-code": "Pairing code",
  none: "No authentication",
};

export type ConnectorCategory =
  | "AI models"
  | "Development"
  | "Automation"
  | "Infrastructure"
  | "Business"
  | "Creative"
  | "Agents"
  | "Devices"
  | "Custom";

export interface ConnectorTemplate {
  id: string;
  name: string;
  category: ConnectorCategory;
  summary: string;
  protocol: Protocol;
  baseUrl: string;
  /** Whether the owner may edit the base URL (self-hosted or custom endpoints). */
  baseUrlEditable: boolean;
  authMethods: AuthMethod[];
  capabilities: Capability[];
  suggestedScopes: string[];
}

export const CONNECTOR_TEMPLATES: ConnectorTemplate[] = [
  {
    id: "relaymodels",
    name: "RelayModels",
    category: "AI models",
    summary: "Your prepaid AI models through one OpenAI-compatible endpoint.",
    protocol: "openai-compatible",
    baseUrl: "https://api.relaymodels.com/v1",
    baseUrlEditable: false,
    authMethods: ["api-key"],
    capabilities: ["text", "reasoning", "tool-calling", "coding", "structured-output"],
    suggestedScopes: [],
  },
  {
    id: "openai-compatible",
    name: "OpenAI-compatible provider",
    category: "AI models",
    summary: "Any other provider or self-hosted router using the OpenAI format.",
    protocol: "openai-compatible",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["api-key", "bearer-token"],
    capabilities: ["text"],
    suggestedScopes: [],
  },
  {
    id: "anthropic-compatible",
    name: "Anthropic-compatible provider",
    category: "AI models",
    summary: "Any provider using the Anthropic Messages format.",
    protocol: "anthropic-compatible",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["api-key"],
    capabilities: ["text", "reasoning", "tool-calling", "vision"],
    suggestedScopes: [],
  },
  {
    id: "media-provider",
    name: "Media provider",
    category: "Creative",
    summary: "Image, video, audio or voice generation from a provider you choose.",
    protocol: "rest",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["api-key", "bearer-token"],
    capabilities: ["image-generation", "video-generation", "audio-generation", "text-to-speech"],
    suggestedScopes: ["generate media"],
  },
  {
    id: "social-channel",
    name: "Social channel",
    category: "Creative",
    summary: "A social account for scheduling and publishing content.",
    protocol: "oauth",
    baseUrl: "",
    baseUrlEditable: false,
    authMethods: ["oauth"],
    capabilities: [],
    suggestedScopes: ["read profile", "publish content"],
  },
  {
    id: "github",
    name: "GitHub",
    category: "Development",
    summary: "Repositories, branches, pull requests and issues.",
    protocol: "oauth",
    baseUrl: "https://api.github.com",
    baseUrlEditable: false,
    authMethods: ["oauth", "personal-access-token"],
    capabilities: [],
    suggestedScopes: ["read repositories", "write pull requests", "read issues"],
  },
  {
    id: "supabase",
    name: "Supabase",
    category: "Development",
    summary: "Manage a Supabase project's database and settings.",
    protocol: "rest",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["personal-access-token", "service-account"],
    capabilities: [],
    suggestedScopes: ["read schema", "run migrations"],
  },
  {
    id: "n8n",
    name: "n8n",
    category: "Automation",
    summary: "Run and monitor workflows on your n8n instance.",
    protocol: "n8n",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["api-key"],
    capabilities: [],
    suggestedScopes: [],
  },
  {
    id: "webhook",
    name: "Webhook",
    category: "Automation",
    summary: "Let another service notify Trinity Omni when something happens.",
    protocol: "webhook",
    baseUrl: "",
    baseUrlEditable: false,
    authMethods: ["bearer-token", "none"],
    capabilities: [],
    suggestedScopes: [],
  },
  {
    id: "vercel",
    name: "Vercel",
    category: "Infrastructure",
    summary: "Deployments and environments on Vercel.",
    protocol: "rest",
    baseUrl: "https://api.vercel.com",
    baseUrlEditable: false,
    authMethods: ["bearer-token"],
    capabilities: [],
    suggestedScopes: ["read deployments", "create deployments"],
  },
  {
    id: "render",
    name: "Render",
    category: "Infrastructure",
    summary: "Services and deployments on Render.",
    protocol: "rest",
    baseUrl: "https://api.render.com/v1",
    baseUrlEditable: false,
    authMethods: ["api-key"],
    capabilities: [],
    suggestedScopes: ["read services", "trigger deploys"],
  },
  {
    id: "contabo",
    name: "Contabo",
    category: "Infrastructure",
    summary: "Servers that host execution workers.",
    protocol: "rest",
    baseUrl: "https://api.contabo.com/v1",
    baseUrlEditable: false,
    authMethods: ["service-account"],
    capabilities: [],
    suggestedScopes: ["read instances"],
  },
  {
    id: "ghl",
    name: "GHL",
    category: "Business",
    summary: "Contacts, pipelines and messaging in GoHighLevel.",
    protocol: "oauth",
    baseUrl: "",
    baseUrlEditable: false,
    authMethods: ["oauth", "api-key"],
    capabilities: [],
    suggestedScopes: ["read contacts", "write contacts"],
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "Business",
    summary: "Read payments and customers.",
    protocol: "rest",
    baseUrl: "https://api.stripe.com",
    baseUrlEditable: false,
    authMethods: ["api-key"],
    capabilities: [],
    suggestedScopes: ["read payments"],
  },
  {
    id: "muse",
    name: "MUSE",
    category: "Agents",
    summary: "An external AI employee that accepts missions.",
    protocol: "external-agent",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["bearer-token", "api-key"],
    capabilities: ["text", "tool-calling"],
    suggestedScopes: ["receive missions", "report results"],
  },
  {
    id: "external-agent",
    name: "External AI agent",
    category: "Agents",
    summary: "Any other AI worker that runs outside Trinity Omni.",
    protocol: "external-agent",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["bearer-token", "api-key"],
    capabilities: ["text"],
    suggestedScopes: ["receive missions"],
  },
  {
    id: "mcp-remote",
    name: "Remote MCP server",
    category: "Custom",
    summary: "A hosted MCP server that adds tools and resources.",
    protocol: "mcp-remote",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["oauth", "bearer-token", "none"],
    capabilities: [],
    suggestedScopes: [],
  },
  {
    id: "mcp-stdio",
    name: "Local MCP server",
    category: "Custom",
    summary: "A local MCP command. Needs the desktop companion to run.",
    protocol: "mcp-stdio",
    baseUrl: "",
    baseUrlEditable: false,
    authMethods: ["none"],
    capabilities: [],
    suggestedScopes: [],
  },
  {
    id: "openapi",
    name: "OpenAPI definition",
    category: "Custom",
    summary: "Turn an API description into tools.",
    protocol: "openapi",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["api-key", "bearer-token", "none"],
    capabilities: [],
    suggestedScopes: [],
  },
  {
    id: "rest",
    name: "Custom REST API",
    category: "Custom",
    summary: "Connect any HTTP API by hand.",
    protocol: "rest",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["api-key", "bearer-token", "none"],
    capabilities: [],
    suggestedScopes: [],
  },
  {
    id: "custom-execution",
    name: "Custom execution provider",
    category: "Custom",
    summary: "Your own worker for running missions and commands.",
    protocol: "custom-execution",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["bearer-token"],
    capabilities: [],
    suggestedScopes: ["run commands"],
  },
  {
    id: "cloud-browser",
    name: "Cloud browser",
    category: "Devices",
    summary: "A remote browser the system can operate with your approval.",
    protocol: "custom-execution",
    baseUrl: "",
    baseUrlEditable: true,
    authMethods: ["bearer-token"],
    capabilities: [],
    suggestedScopes: ["open pages", "click and type"],
  },
  {
    id: "desktop-companion",
    name: "Desktop companion",
    category: "Devices",
    summary: "Pair your computer for local tools and computer control.",
    protocol: "companion",
    baseUrl: "",
    baseUrlEditable: false,
    authMethods: ["pairing-code"],
    capabilities: [],
    suggestedScopes: ["view screen", "control keyboard and mouse", "run local MCP servers"],
  },
  {
    id: "mobile-companion",
    name: "Mobile companion",
    category: "Devices",
    summary: "Pair your phone for notifications and supported phone actions.",
    protocol: "companion",
    baseUrl: "",
    baseUrlEditable: false,
    authMethods: ["pairing-code"],
    capabilities: [],
    suggestedScopes: ["send notifications", "share files"],
  },
];

export function getTemplate(id: string | null | undefined): ConnectorTemplate | undefined {
  return CONNECTOR_TEMPLATES.find((template) => template.id === id);
}
