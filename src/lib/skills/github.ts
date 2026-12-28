/** Reads a SKILL.md from a public GitHub repository, straight from the browser. No key is used. */
export interface GitHubTarget {
  owner: string;
  repo: string;
  ref: string;
  path: string;
}

export function parseGitHubUrl(input: string): GitHubTarget | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
    return null;
  if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  const [owner, repoRaw, kind, ref, ...rest] = parts;
  if (!owner || !repoRaw || !/^[a-zA-Z0-9-]+$/.test(owner) || !/^[a-zA-Z0-9_.-]+$/.test(repoRaw))
    return null;
  const repo = repoRaw.replace(/\.git$/, "");
  if (!kind) return { owner, repo, ref: "HEAD", path: "" };
  if ((kind !== "tree" && kind !== "blob") || !ref) return null;
  return { owner, repo, ref, path: rest.join("/") };
}

export function rawSkillUrl(target: GitHubTarget): string {
  const file = /\.md$/i.test(target.path)
    ? target.path
    : [target.path, "SKILL.md"].filter(Boolean).join("/");
  return `https://raw.githubusercontent.com/${target.owner}/${target.repo}/${target.ref}/${file}`;
}

export type PublicSkillResult =
  { ok: true; text: string; source: string } | { ok: false; message: string };

export async function fetchPublicSkill(input: string): Promise<PublicSkillResult> {
  const target = parseGitHubUrl(input);
  if (!target)
    return { ok: false, message: "This does not look like a GitHub repository or folder link." };
  try {
    const response = await fetch(rawSkillUrl(target), {
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 404) {
      return {
        ok: false,
        message:
          "No SKILL.md was found there. If the repository is private, it needs a GitHub connection, which is not available yet.",
      };
    }
    if (!response.ok)
      return {
        ok: false,
        message: `GitHub answered with an error (${response.status}). Nothing was imported.`,
      };
    const reader = response.body?.getReader();
    if (!reader) return { ok: false, message: "The response body was unavailable." };
    let size = 0;
    let text = "";
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512 * 1024) {
        await reader.cancel();
        return { ok: false, message: "SKILL.md exceeds 512 KB." };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return {
      ok: true,
      text,
      source: `GitHub: ${target.owner}/${target.repo}${target.path ? `/${target.path}` : ""}`,
    };
  } catch {
    return {
      ok: false,
      message: "GitHub could not be reached from this browser. Nothing was imported.",
    };
  }
}
