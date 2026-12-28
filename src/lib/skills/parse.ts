/**
 * Client-side inspection of pasted or uploaded skill and plugin text.
 * Reads metadata only. Nothing found in a package is ever executed.
 */

export interface ParsedSkill {
  name: string;
  description: string;
  version: string;
  author: string;
  license: string;
  requiredTools: string[];
  dependencies: string[];
  body: string;
  hasScripts: boolean;
  warnings: string[];
}

function splitList(value: string): string[] {
  return value
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((item) => item.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

/** Parse SKILL.md text: optional YAML-style frontmatter between --- lines, then instructions. */
export function parseSkillMarkdown(text: string): ParsedSkill {
  const warnings: string[] = [];
  const meta: Record<string, string> = {};
  let body = text.trim();

  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(body);
  if (match) {
    body = (match[2] ?? "").trim();
    for (const line of (match[1] ?? "").split(/\r?\n/)) {
      const pair = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
      if (pair?.[1])
        meta[pair[1].toLowerCase()] = (pair[2] ?? "").trim().replace(/^["']|["']$/g, "");
    }
  } else {
    warnings.push("No frontmatter found. Name and description were taken from the text.");
  }

  const heading = /^#\s+(.+)$/m.exec(body)?.[1]?.trim();
  const firstParagraph = body
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .find((block) => block && !block.startsWith("#"));

  const name = meta["name"] || heading || "Untitled skill";
  const description = meta["description"] || (firstParagraph ?? "").slice(0, 240);
  if (!meta["description"]) warnings.push("No description in frontmatter.");
  if (!body) warnings.push("The skill has no instructions.");

  const hasScripts =
    /(^|\s|\/)scripts\//.test(text) || /```(bash|sh|shell|python|node|js)\b/i.test(text);
  if (hasScripts) {
    warnings.push(
      "References executable scripts. These need separate review and are never run automatically.",
    );
  }

  return {
    name,
    description,
    version: meta["version"] || "0.0.0",
    author: meta["author"] || "Unknown",
    license: meta["license"] || "Not stated",
    requiredTools: splitList(meta["allowed-tools"] ?? meta["tools"] ?? ""),
    dependencies: splitList(meta["dependencies"] ?? ""),
    body,
    hasScripts,
    warnings,
  };
}

export interface ParsedPlugin {
  name: string;
  description: string;
  version: string;
  author: string;
  license: string;
  adds: { skills: number; agents: number; commands: number; mcpServers: number; hooks: number };
  hasScripts: boolean;
  needsCredentials: boolean;
}

function countOf(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === "object") return Object.keys(value).length;
  return typeof value === "string" && value ? 1 : 0;
}

/** Parse a plugin manifest (.claude-plugin/plugin.json style). Throws on invalid JSON. */
export function parsePluginManifest(text: string): ParsedPlugin {
  const raw: unknown = JSON.parse(text);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("A plugin manifest must be a JSON object.");
  }
  const manifest = raw as Record<string, unknown>;
  const author = manifest["author"];
  const authorName =
    typeof author === "string"
      ? author
      : author && typeof author === "object"
        ? String((author as Record<string, unknown>)["name"] ?? "Unknown")
        : "Unknown";
  const hooks = countOf(manifest["hooks"]);
  const mcpServers = countOf(manifest["mcpServers"]);
  return {
    name: typeof manifest["name"] === "string" ? manifest["name"] : "Untitled plugin",
    description: typeof manifest["description"] === "string" ? manifest["description"] : "",
    version: typeof manifest["version"] === "string" ? manifest["version"] : "0.0.0",
    author: authorName,
    license: typeof manifest["license"] === "string" ? manifest["license"] : "Not stated",
    adds: {
      skills: countOf(manifest["skills"]),
      agents: countOf(manifest["agents"]),
      commands: countOf(manifest["commands"]),
      mcpServers,
      hooks,
    },
    hasScripts: hooks > 0 || /"command"\s*:/.test(text),
    needsCredentials: /\$\{?[A-Z0-9_]*(KEY|TOKEN|SECRET)/.test(text),
  };
}

export interface ImportedServer {
  name: string;
  kind: "local" | "remote";
  target: string;
  args: string[];
  envNames: string[];
}

/**
 * Inspect a Claude Desktop / Claude Code configuration. Environment variable VALUES are
 * dropped here and never reach the interface; only their names are kept.
 */
export function parseClaudeConfig(text: string): ImportedServer[] {
  const raw: unknown = JSON.parse(text);
  if (!raw || typeof raw !== "object") throw new Error("The configuration must be a JSON object.");
  const servers = (raw as Record<string, unknown>)["mcpServers"];
  if (!servers || typeof servers !== "object") {
    throw new Error('No "mcpServers" section was found in this configuration.');
  }
  const out: ImportedServer[] = [];
  for (const [name, value] of Object.entries(servers as Record<string, unknown>)) {
    if (!value || typeof value !== "object") continue;
    const entry = value as Record<string, unknown>;
    const url = entry["url"];
    const command = entry["command"];
    const env = entry["env"];
    // Positional arguments may contain bare credentials. Never copy them into a draft.
    const args =
      Array.isArray(entry["args"]) && entry["args"].length
        ? ["[arguments omitted — configure securely]"]
        : [];
    let target = "unknown";
    if (typeof url === "string") {
      try {
        const parsed = new URL(url);
        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
          // Query, userinfo and fragment may carry tokens.
          target = parsed.origin + parsed.pathname;
        }
      } catch {
        /* invalid target remains unknown */
      }
    } else if (typeof command === "string") {
      // Only import a plain executable token, never an embedded command line.
      target = /^[a-zA-Z0-9._-]+$/.test(command)
        ? command
        : "[command omitted — configure securely]";
    }
    out.push({
      name,
      kind: typeof url === "string" ? "remote" : "local",
      target,
      args,
      envNames: env && typeof env === "object" ? Object.keys(env) : [],
    });
  }
  return out;
}
