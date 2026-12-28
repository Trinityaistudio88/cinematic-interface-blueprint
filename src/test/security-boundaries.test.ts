import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { preflightZip } from "@/lib/skills/archive";
import { parseClaudeConfig } from "@/lib/skills/parse";
import { parseGitHubUrl } from "@/lib/skills/github";

describe("untrusted extension input", () => {
  it("refuses ZIPs with traversal, oversized skill declarations", async () => {
    const zip = new JSZip();
    zip.file("../SKILL.md", "# test");
    const traversal = await zip.generateAsync({ type: "arraybuffer" });
    expect(() => preflightZip(traversal)).toThrow();
    const oversized = new JSZip();
    oversized.file("SKILL.md", "x".repeat(513 * 1024));
    const raw = await oversized.generateAsync({ type: "arraybuffer", compression: "DEFLATE" });
    expect(() => preflightZip(raw)).toThrow();
  });
  it("accepts ordinary small archives", async () => {
    const zip = new JSZip();
    zip.file("skill/SKILL.md", "# test");
    const raw = await zip.generateAsync({ type: "arraybuffer" });
    expect(() => preflightZip(raw)).not.toThrow();
  });
  it("drops positional secrets and URL userinfo, query and fragment", () => {
    const records = parseClaudeConfig(
      JSON.stringify({
        mcpServers: {
          local: {
            command: "npx",
            args: ["--token", "private-value"],
            env: { SECRET: "another-value" },
          },
          remote: {
            url: "https://user:password@example.com/mcp?token=hidden-value#private-fragment",
          },
        },
      }),
    );
    const result = JSON.stringify(records);
    for (const value of [
      "private-value",
      "another-value",
      "password",
      "hidden-value",
      "private-fragment",
    ])
      expect(result).not.toContain(value);
    expect(records[1]?.target).toBe("https://example.com/mcp");
  });
  it("restricts public GitHub fetch inputs to credential-free HTTPS", () => {
    expect(parseGitHubUrl("http://github.com/a/b")).toBeNull();
    expect(parseGitHubUrl("https://user:secret@github.com/a/b")).toBeNull();
    expect(parseGitHubUrl("https://github.com/a/b?token=private")).toBeNull();
  });
});
