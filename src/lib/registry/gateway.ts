/**
 * Gateway rules: which connection may answer a request, in which order, and which
 * verification checks a connection type has. Pure functions; the gateway service itself
 * is pending backend (see src/lib/api/client.ts).
 */
import { type Capability, type Connection, connectionStatus, type Protocol } from "@/lib/contracts";

export const AI_PROTOCOLS: Protocol[] = ["openai-compatible", "anthropic-compatible"];
export const MCP_PROTOCOLS: Protocol[] = ["mcp-remote", "mcp-stdio"];

export interface GatewaySettings {
  defaultModelId: string | null;
  /** Connection ids in the order the owner wants them tried. */
  fallbackOrder: string[];
  timeoutSeconds: number;
  retries: number;
  /** Prepaid monthly cap across all providers. Null means not set. */
  monthlyCapUsd: number | null;
  /** Prepaid-only policy: automatic top-ups can never be switched on from here. */
  autoTopUp: false;
}

export const DEFAULT_GATEWAY: GatewaySettings = {
  defaultModelId: null,
  fallbackOrder: [],
  timeoutSeconds: 60,
  retries: 2,
  monthlyCapUsd: null,
  autoTopUp: false,
};

export function isAiConnection(connection: Pick<Connection, "protocol">): boolean {
  return AI_PROTOCOLS.includes(connection.protocol);
}

/** AI connections in the owner's order; ones not yet ordered keep their place at the end. */
export function orderedProviders(connections: Connection[], order: string[]): Connection[] {
  const rank = (id: string) => {
    const index = order.indexOf(id);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  return connections
    .filter(isAiConnection)
    .map((connection, index) => ({ connection, index }))
    .sort((a, b) => rank(a.connection.id) - rank(b.connection.id) || a.index - b.index)
    .map((entry) => entry.connection);
}

/** Only connections that are verified live and not paused may receive a request. */
export function routeCandidates(connections: Connection[], order: string[]): Connection[] {
  return orderedProviders(connections, order).filter(
    (connection) => connectionStatus(connection) === "verified-live" && !connection.paused,
  );
}

export const CAPABILITY_TIERS = ["claimed", "requested", "detected", "tested", "verified"] as const;
export type CapabilityTier = (typeof CAPABILITY_TIERS)[number];

export const TIER_LABELS: Record<CapabilityTier, string> = {
  claimed: "Provider claims",
  requested: "Requested",
  detected: "Detected",
  tested: "Tested",
  verified: "Verified",
};

/** The strongest evidence that exists for one capability of a connection. */
export function capabilityTier(
  connection: Connection,
  claimed: Capability[],
  capability: Capability,
): CapabilityTier | null {
  if (connection.verifiedCapabilities.includes(capability)) return "verified";
  if (connection.testedCapabilities?.includes(capability)) return "tested";
  if (connection.detectedCapabilities?.includes(capability)) return "detected";
  if (connection.requestedCapabilities.includes(capability)) return "requested";
  if (claimed.includes(capability)) return "claimed";
  return null;
}

export interface CheckDef {
  id: string;
  label: string;
  detail: string;
  for: "all" | "auth" | "ai" | "tools" | "mcp";
}

export const CHECKS: CheckDef[] = [
  { id: "reach", label: "Reach the service", detail: "The address answers.", for: "all" },
  {
    id: "auth",
    label: "Accept the key",
    detail: "The stored credential is accepted.",
    for: "auth",
  },
  { id: "models", label: "Discover models", detail: "The provider lists its models.", for: "ai" },
  {
    id: "streaming",
    label: "Stream a reply",
    detail: "Words arrive as they are written.",
    for: "ai",
  },
  { id: "tool-calling", label: "Call a tool", detail: "The model can ask for a tool.", for: "ai" },
  {
    id: "structured-output",
    label: "Structured output",
    detail: "The model returns data in a set shape.",
    for: "ai",
  },
  { id: "vision", label: "Read an image", detail: "Only where the model supports it.", for: "ai" },
  {
    id: "tools",
    label: "Discover tools",
    detail: "The service lists what it can do.",
    for: "tools",
  },
  {
    id: "resources",
    label: "Discover resources",
    detail: "Files and data the server offers.",
    for: "mcp",
  },
];

const TOOL_PROTOCOLS: Protocol[] = [...MCP_PROTOCOLS, "openapi", "n8n"];

/** The verification checks that make sense for a connection. */
export function checksFor(connection: Pick<Connection, "protocol" | "authMethod">): CheckDef[] {
  return CHECKS.filter((check) => {
    switch (check.for) {
      case "all":
        return true;
      case "auth":
        return connection.authMethod !== "none";
      case "ai":
        return AI_PROTOCOLS.includes(connection.protocol);
      case "tools":
        return TOOL_PROTOCOLS.includes(connection.protocol);
      case "mcp":
        return MCP_PROTOCOLS.includes(connection.protocol);
    }
  });
}
